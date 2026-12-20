export const transitions = [
  { key: 'manual', label: 'Manual', summary: 'You start every break and focus round.' },
  { key: 'auto-breaks', label: 'Auto breaks', summary: 'Breaks start automatically. You start the next focus round.' },
  { key: 'fully-automatic', label: 'Fully automatic', summary: 'Breaks and focus rounds start automatically until the cycle ends.' },
] as const;
