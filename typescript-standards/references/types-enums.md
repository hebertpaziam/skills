# Types: enums

## Rules

- Consider a literal union first. Use an enum only when it brings real clarity, interoperability or better semantics.
- An enum lives alone in `<name>.enum.ts` (kebab-case): one enum per file, never inside implementation files (services, helpers, UI code, state stores).
- The same file exports the label map of its values, named `<ENUM_NAME>_LABEL` and typed `Record<Enum, string>`, so a missing member fails the build.

## Do / Don't

```ts
// ❌ enum declared next to implementation, no label map
// user.service.ts
enum UserStatus { ACTIVE, INACTIVE }

// ✅ user-status.enum.ts
export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  [UserStatus.ACTIVE]: 'Active',
  [UserStatus.INACTIVE]: 'Inactive',
};
```

## Check

- A simpler union such as `'active' | 'inactive'` was considered and rejected for a stated reason.
