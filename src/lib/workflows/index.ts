import { defineSchedule, hourly, registerWorkflows } from "@lovable.dev/workflows-sdk";
import { sourceMonitor } from "./source-monitor";
export default registerWorkflows({
  workflows: [sourceMonitor],
  triggers: [
    defineSchedule({
      id: "monitor-official-sources",
      workflow: sourceMonitor,
      cadence: hourly(),
      timeZone: "UTC",
      input: {},
      overlapPolicy: "skip",
      enabled: true,
    }),
  ],
});
