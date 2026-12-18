# Components

Official docs: https://angular.dev/guide/components

Covers components, signal inputs/outputs/models, host elements and template control flow.

## House rules

- Standalone by default; never write `standalone: true` (default since v19; on older versions check the project).
- No `Component` suffix on class names (`UserCard`, not `UserCardComponent`) unless the project is configured that way.
- `ChangeDetectionStrategy.OnPush` always. Signals for all state; `computed` instead of getters and setters.
- Keep components small and focused: extract logic into services or child components; no complex logic in templates, use `computed`.
- Create the `.spec.ts` when there is logic to test, following [testing-conventions.md](testing-conventions.md).
- Styles and template classes follow [component-styles.md](component-styles.md).

## Inputs, outputs and models

- Use `input()`, `input.required<T>()`, `output<T>()` and `model()`. Never `@Input`, `@Output` or `EventEmitter`.
- Required data is `input.required()`, so a missing binding fails at build time.
- Input `transform` functions are pure and statically analyzable (`booleanAttribute`, `numberAttribute`).
- Output names are camelCase without an `on` prefix (`valueChanged`) and never collide with native DOM events (`click`, `submit`). Input names never collide with DOM properties (`id`, `title`).
- Do not expose `aria-*` or helper text as inputs; keep accessibility internal to the component.

## Host element

- Bind through the `host` key in the metadata; never `@HostBinding` or `@HostListener`.
- Read static host attributes with `inject(new HostAttributeToken('type'))` (it throws if the attribute is missing, unless `{ optional: true }`).
- Collisions between a host binding and a consumer binding: static vs static, the consumer wins; static vs dynamic, the dynamic wins; dynamic vs dynamic, the component's host binding wins.

## Template control flow

- Use `@if`, `@for` and `@switch`; never `*ngIf`, `*ngFor`. `@if (user.settings(); as settings)` aliases the result.
- `@for` requires `track` with a stable identity (`item.id`), not `$index` for lists that reorder. Add `@empty` when an empty state exists.
- `@switch` compares with `===` and has no fallthrough. For union types, end with `@default never;` so a new member fails the build.
- Prefer `[class.x]` and `[style.x]` bindings over `ngClass` and `ngStyle`. Use `NgOptimizedImage` for static images.

## Example

```ts
@Component({
  selector: 'app-user-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.active]': 'active()', '(keydown.enter)': 'select()' },
  template: `
    @for (tag of tags(); track tag.id) {
      <span>{{ tag.label }}</span>
    } @empty {
      <span>No tags</span>
    }
  `,
})
export class UserCard {
  readonly name = input.required<string>();
  readonly active = input(false, { transform: booleanAttribute });
  readonly tags = input<ITag[]>([]);
  readonly selected = output<string>();

  select(): void {
    this.selected.emit(this.name());
  }
}
```
