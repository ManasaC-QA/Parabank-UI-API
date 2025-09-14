export type RunState = {
  username?: string;
  password?: string;
  customerId?: string;
  primaryAccountId?: string;
  newSavingsAccountId?: string;
  billPayAmount?: number;
  billPayPayee?: string;
};

let state: Record<string, any> = {};

export function loadState(): RunState {
  return state;
}

export function mergeState(newState: Record<string, any>): void {
  state = { ...state, ...newState };
  console.log('State updated:', state);
}

export function getState(): Record<string, any> {
  return state;
}
