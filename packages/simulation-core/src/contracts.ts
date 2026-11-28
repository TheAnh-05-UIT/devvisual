// Contracts shared by standalone simulators and the command runtime.
export type SimulationValue =
  | null
  | boolean
  | number
  | string
  | readonly SimulationValue[]
  | SimulationPayload;

export type SimulationPayload = Readonly<{
  [key: string]: SimulationValue;
}>;

export type SimulationEvent = Readonly<{
  id: string;
  type: string;
  sequence: number;
  occurredAt: string;
  payload: SimulationPayload;
}>;

export type ExecutionResult<TState> =
  | Readonly<{
      status: "succeeded";
      nextState: TState;
      events: readonly SimulationEvent[];
    }>
  | Readonly<{
      status: "failed";
      code: string;
      message: string;
      nextState: TState;
      events: readonly SimulationEvent[];
    }>;

export type Simulator<TCommand, TState> = Readonly<{
  execute(command: TCommand, state: Readonly<TState>): ExecutionResult<TState>;
}>;
