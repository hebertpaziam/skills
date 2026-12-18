# Principles: SOLID, SoC and Object Calisthenics

Heuristics to judge a design, never laws and never a reason to add complexity.

## Rules

- **SRP**: a type, module or class has one coherent responsibility.
- **OCP**: extract extension points only under real variation pressure, not out of speculation.
- **LSP**: do not model inheritance when substitutability is not guaranteed.
- **ISP**: small, focused contracts over bloated interfaces.
- **DIP**: depend on contracts and clear boundaries when decoupling brings real value.
- **SoC**: separate domain modeling, IO, external adaptation, validation and presentation. Do not mix boundary parsing, business logic and transport details in one module without need.
- **Object Calisthenics** is optional design pressure: use it to spot bloated classes, deep nesting, leaked state and weak encapsulation, never at the cost of idiomatic TypeScript.
- In TypeScript, functions, modules, unions and composition solve most of what classical hierarchies solve in other languages.

## Do / Don't

```ts
// ❌ one wide contract: a reader must implement writing, exporting and auditing
export interface IOrderRepository {
  find(id: string): Promise<IOrder | undefined>;
  save(order: IOrder): Promise<void>;
  exportCsv(): Promise<string>;
  audit(id: string): Promise<void>;
}

// ✅ small contracts, each consumer depends on what it uses
export interface IOrderReader {
  find(id: string): Promise<IOrder | undefined>;
}
export interface IOrderWriter {
  save(order: IOrder): Promise<void>;
}
```

## Check

- A principle was used to improve clarity, not to justify an extra layer.
