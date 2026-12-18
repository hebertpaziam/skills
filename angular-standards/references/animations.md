# Animations

Official docs: https://angular.dev/guide/animations

Check the project's Angular version first. From v20.2 use native CSS with `animate.enter` and `animate.leave`; older projects may still use the deprecated `@angular/animations` DSL.

## House rules

- Prefer native CSS animations and transitions; toggle state with `[class.open]="isOpen()"`.
- Never mix the legacy DSL (`trigger`, `transition`) with `animate.enter`/`animate.leave` in one component.

## animate.enter and animate.leave (v20.2+)

```html
@if (isShown()) {
  <div animate.enter="enter-animation" animate.leave="leave-animation">...</div>
}
```

- Angular removes the enter classes when the animation ends, and for `animate.leave` waits for it to end before removing the element.
- With `(animate.leave)="onLeave($event)"` (for example to run GSAP), you must call `event.animationComplete()` when done, or the element is never removed.
- Animate auto height with `grid-template-rows: 0fr` to `1fr` and `overflow: hidden` on the child.
- Stagger with different `animation-delay` values; run in parallel with several animations in the `animation` shorthand.

## Route transitions (View Transitions API)

- Enable with `provideRouter(routes, withViewTransitions())`. It is a progressive enhancement: unsupported browsers navigate without the animation.
- Style `::view-transition-old(root)` and `::view-transition-new(root)` in the **global** stylesheet; component-scoped CSS cannot reach them.
- Give shared elements a unique `view-transition-name` (for example a header image) so they morph across routes.
- Skip the animation for specific navigations with `onViewTransitionCreated` and `transition.skipTransition()`.

## Legacy DSL (deprecated)

Only when the project already uses it: `provideAnimationsAsync()` at bootstrap and `trigger`/`state`/`transition` in the component `animations` metadata.
