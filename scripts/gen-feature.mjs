#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const rawName = process.argv[2];

if (!rawName || !/^[a-zA-Z][a-zA-Z0-9-_]*$/.test(rawName)) {
  console.error('Usage: make feature name=<featureName>  (e.g. make feature name=profile)');
  process.exit(1);
}

const camel = rawName
  .trim()
  .replace(/[-_]+(.)/g, (_, chr) => chr.toUpperCase())
  .replace(/^[A-Z]/, (chr) => chr.toLowerCase());

const pascal = camel.charAt(0).toUpperCase() + camel.slice(1);
const baseDir = path.join(process.cwd(), 'src', 'features', camel);

if (fs.existsSync(baseDir)) {
  console.error(`[gen-feature] Feature "${camel}" already exists at ${baseDir}`);
  process.exit(1);
}

const files = {
  [`data/${camel}Dto.ts`]: `import { z } from 'zod';\n\nexport const ${pascal}DtoSchema = z.object({\n  id: z.string(),\n});\n\nexport type ${pascal}Dto = z.infer<typeof ${pascal}DtoSchema>;\n`,
  [`data/${camel}Mapper.ts`]: `import type { ${pascal}Entity } from '../domain/${pascal}';\nimport type { ${pascal}Dto } from './${camel}Dto';\n\nexport function map${pascal}DtoToEntity(dto: ${pascal}Dto): ${pascal}Entity {\n  return {\n    id: dto.id,\n  };\n}\n`,
  [`data/${camel}Repository.ts`]: `import { httpClient } from '@/core/network/httpClient';\nimport type { ${pascal}Entity } from '../domain/${pascal}';\nimport { ${pascal}DtoSchema } from './${camel}Dto';\nimport { map${pascal}DtoToEntity } from './${camel}Mapper';\n\nexport const ${camel}Repository = {\n  async fetchById(id: string, signal?: AbortSignal): Promise<${pascal}Entity> {\n    const res = await httpClient.get(\`/${camel}/\${id}\`, { signal });\n    return map${pascal}DtoToEntity(${pascal}DtoSchema.parse(res.data));\n  },\n};\n`,
  [`domain/${pascal}.ts`]: `export interface ${pascal}Entity {\n  id: string;\n}\n`,
  [`domain/${camel}UseCase.ts`]: `import { ${camel}Repository } from '../data/${camel}Repository';\nimport type { ${pascal}Entity } from './${pascal}';\n\nexport async function get${pascal}UseCase(\n  id: string,\n  signal?: AbortSignal,\n): Promise<${pascal}Entity> {\n  return ${camel}Repository.fetchById(id, signal);\n}\n`,
  [`presentation/hooks/use${pascal}Query.ts`]: `import { useQuery } from '@tanstack/react-query';\nimport { CachePolicy, getQueryCacheOptions } from '@/core/network/queryClient';\nimport { get${pascal}UseCase } from '../../domain/${camel}UseCase';\n\nexport const ${camel}QueryKeys = {\n  all: ['${camel}'] as const,\n  detail: (id: string) => ['${camel}', 'detail', id] as const,\n};\n\nexport function use${pascal}Query(id: string) {\n  return useQuery({\n    queryKey: ${camel}QueryKeys.detail(id),\n    queryFn: ({ signal }) => get${pascal}UseCase(id, signal),\n    enabled: Boolean(id),\n    ...getQueryCacheOptions(CachePolicy.StaleWhileRevalidate),\n  });\n}\n`,
  [`presentation/screens/${pascal}Screen.tsx`]: `import React from 'react';\nimport { useAppStyle } from '@/shared/theme';\nimport { AppText, ScreenWrapper } from '@/shared/ui';\n\nexport function ${pascal}Screen() {\n  const style = useAppStyle();\n\n  return (\n    <ScreenWrapper centered>\n      <AppText style={style.headlineSmall.bold}>${pascal}</AppText>\n    </ScreenWrapper>\n  );\n}\n`,
  ['index.ts']: `// Public API for cross-feature imports — keep internal data/state files private.\nexport type { ${pascal}Entity } from './domain/${pascal}';\nexport { get${pascal}UseCase } from './domain/${camel}UseCase';\nexport { ${camel}QueryKeys, use${pascal}Query } from './presentation/hooks/use${pascal}Query';\nexport { ${pascal}Screen } from './presentation/screens/${pascal}Screen';\n`,
};

for (const [relPath, content] of Object.entries(files)) {
  const fullPath = path.join(baseDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

console.log(`[gen-feature] Created Clean Architecture skeleton at src/features/${camel}/`);
console.log(
  `Next step: mount ${pascal}Screen in src/navigation/navigators/ (add Redux slice only if client state is needed).`,
);
