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
  [`data/${camel}Repository.ts`]: `import { httpClient } from '@/core/network/httpClient';\nimport type { ${pascal}Entity } from '../domain/${pascal}';\nimport { ${pascal}DtoSchema } from './${camel}Dto';\nimport { map${pascal}DtoToEntity } from './${camel}Mapper';\n\nexport const ${camel}Repository = {\n  async fetchById(id: string): Promise<${pascal}Entity> {\n    const res = await httpClient.get(\`/${camel}/\${id}\`);\n    return map${pascal}DtoToEntity(${pascal}DtoSchema.parse(res.data));\n  },\n};\n`,
  [`domain/${pascal}.ts`]: `export interface ${pascal}Entity {\n  id: string;\n}\n`,
  [`domain/${camel}UseCase.ts`]: `import { ${camel}Repository } from '../data/${camel}Repository';\nimport type { ${pascal}Entity } from './${pascal}';\n\nexport async function get${pascal}UseCase(id: string): Promise<${pascal}Entity> {\n  return ${camel}Repository.fetchById(id);\n}\n`,
  [`presentation/state/${camel}Thunks.ts`]: `import { createAsyncThunk } from '@reduxjs/toolkit';\nimport { get${pascal}UseCase } from '../../domain/${camel}UseCase';\nimport type { ${pascal}Entity } from '../../domain/${pascal}';\n\nexport const fetch${pascal}Thunk = createAsyncThunk<${pascal}Entity, string>(\n  '${camel}/fetch',\n  async (id) => get${pascal}UseCase(id),\n);\n`,
  [`presentation/state/${camel}Slice.ts`]: `import { createSlice } from '@reduxjs/toolkit';\nimport { LocaleKeys, type LocaleKey } from '@/core/i18n';\nimport type { ${pascal}Entity } from '../../domain/${pascal}';\nimport { fetch${pascal}Thunk } from './${camel}Thunks';\n\nexport interface ${pascal}State {\n  item: ${pascal}Entity | null;\n  loading: boolean;\n  errorKey: LocaleKey | null;\n}\n\nconst initialState: ${pascal}State = {\n  item: null,\n  loading: false,\n  errorKey: null,\n};\n\nconst ${camel}Slice = createSlice({\n  name: '${camel}',\n  initialState,\n  reducers: {\n    reset${pascal}State: () => initialState,\n  },\n  extraReducers: (builder) => {\n    builder\n      .addCase(fetch${pascal}Thunk.pending, (state) => {\n        state.loading = true;\n        state.errorKey = null;\n      })\n      .addCase(fetch${pascal}Thunk.fulfilled, (state, action) => {\n        state.loading = false;\n        state.item = action.payload;\n      })\n      .addCase(fetch${pascal}Thunk.rejected, (state) => {\n        state.loading = false;\n        state.errorKey = LocaleKeys.common.errors.unknown;\n      });\n  },\n});\n\nexport const { reset${pascal}State } = ${camel}Slice.actions;\nexport default ${camel}Slice.reducer;\n`,
  [`presentation/screens/${pascal}Screen.tsx`]: `import React from 'react';\nimport { useAppStyle } from '@/shared/theme';\nimport { AppText, ScreenWrapper } from '@/shared/ui';\n\nexport function ${pascal}Screen() {\n  const style = useAppStyle();\n\n  return (\n    <ScreenWrapper centered>\n      <AppText style={style.headlineSmall.bold}>${pascal}</AppText>\n    </ScreenWrapper>\n  );\n}\n`,
  ['index.ts']: `// Public API for cross-feature imports — keep internal data/state files private.\nexport type { ${pascal}Entity } from './domain/${pascal}';\nexport { get${pascal}UseCase } from './domain/${camel}UseCase';\nexport { ${pascal}Screen } from './presentation/screens/${pascal}Screen';\nexport { default as ${camel}Reducer, reset${pascal}State } from './presentation/state/${camel}Slice';\n`,
};

for (const [relPath, content] of Object.entries(files)) {
  const fullPath = path.join(baseDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

console.log(`[gen-feature] Created Clean Architecture skeleton at src/features/${camel}/`);
console.log(`Next step: register ${camel}Reducer inside src/store/store.ts`);
