# Custom Native Modules (iOS Swift & Android Kotlin)

Place project-specific native modules created with **Expo Modules API** here:

```bash
npx create-expo-module@latest --local modules/my-native-module
```

Rule: Never import from `modules/*` directly inside `src/features/*`.
Always wrap the native module inside `src/core/native/<name>.ts` first.
