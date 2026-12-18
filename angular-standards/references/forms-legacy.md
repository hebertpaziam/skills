# Legacy Forms (Reactive and Template-driven)

Official docs: https://angular.dev/guide/forms

For new forms use [signal-forms.md](signal-forms.md) (Angular v21+). Read this file only when maintaining an existing form.

## House rules

- Match the form strategy the project already uses for that form; do not mix strategies inside one form.
- Reactive forms for complex existing forms; template-driven only for simple existing ones.
- Use typed forms: build with `FormBuilder`/`NonNullableFormBuilder` and read controls through `form.controls.name`, not through casted getters.
- No logic inside `subscribe`; react to changes with `pipe` and `takeUntilDestroyed`, or read the form `events` stream (v18+: `ValueChangeEvent`, `StatusChangeEvent`).
- Show validation errors only when the control is invalid and (touched or dirty); call `markAllAsTouched()` on a failed submit.

## Pitfalls

- `patchValue()` ignores keys that do not exist and fails silently; `setValue()` enforces the full structure. Use `setValue` when the shape must be exact.
- Template-driven: every control with `[(ngModel)]` needs a `name` attribute, or it is not registered in the parent `NgForm`.
- `{ emitEvent: false }` and `{ onlySelf: true }` change propagation; use them deliberately, not to silence loops.

## Example

```ts
export class ProfileEditor {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly form = this.fb.group({
    firstName: ['', Validators.required],
    aliases: this.fb.array([this.fb.control('')]),
  });

  addAlias(): void {
    this.form.controls.aliases.push(this.fb.control(''));
  }
}
```
