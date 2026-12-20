/**
 * Registro reproducible paso a paso del razonamiento del motor.
 * Mismos datos + mismas reglas + misma versión = mismo trazo.
 */
export class ReasoningTrace {
  constructor(meta = {}) {
    this.meta = { ...meta };
    this.steps = [];
  }

  record(stage, title, detail, refs = {}) {
    this.steps.push({
      step: this.steps.length + 1,
      stage,
      title,
      detail,
      wordIds: refs.wordIds || [],
      ruleIds: refs.ruleIds || [],
      hypothesisIds: refs.hypothesisIds || [],
      kind: refs.kind || 'INFO' // 'DATA' | 'RULE' | 'CONFLICT' | 'HYPOTHESIS' | 'REJECTION' | 'TIE' | 'MISSING' | 'INFO'
    });
  }

  toJSON() {
    return {
      meta: this.meta,
      totalSteps: this.steps.length,
      steps: [...this.steps]
    };
  }
}
