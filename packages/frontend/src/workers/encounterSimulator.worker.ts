import { createEncounterSimulatorWorkerRunner, type EncounterSimulatorWorkerInput } from './encounterSimulatorRunner';

const runner = createEncounterSimulatorWorkerRunner((message) => self.postMessage(message));

self.onmessage = (event: MessageEvent<EncounterSimulatorWorkerInput>) => {
  runner.handleMessage(event.data);
};