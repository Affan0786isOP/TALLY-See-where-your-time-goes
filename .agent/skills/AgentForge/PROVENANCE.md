# AgentForge provenance

## Superpowers

The Subagent-Driven Development specialist is based on
[obra/superpowers](https://github.com/obra/superpowers) v7.1.0
(`522986dabe61efd8bee711a6ffe30df679cf6195`). The MIT notice is in
[subagent-driven-development/LICENSE](subagent-driven-development/LICENSE).
The four Bash helpers in `subagent-driven-development/scripts/` are verbatim
copies. The specialist workflow, references and concise prompts are DevForge
adaptations that preserve runtime-neutral capability and approval checks.
The historical long upstream templates were consolidated into the concise
prompts to keep one maintained set.

The previous recorded pin was v7.0.2 (`22f0b463e7a5e579904dd6211a520321035526f7`).
The baseline long prompts and three older helpers matched upstream v6.4.x
blobs. Those three scripts had been copied despite the earlier provenance
record. `sdd-repo` is an additional upstream helper used by the v7.1.0
scripts.

The parallel dispatch specialist adapts an upstream workflow unchanged
between v7.0.2 and v7.1.0. AgentForge's spec and plan reviewer templates
derive from older upstream templates since removed.

## Reference-only sources

DevForge authors the router and shared orchestration references. These
sources informed the design and supplied no vendored files.

| Source | Audited commit | License |
|---|---|---|
| [vmitsaras/Agent-Skills](https://github.com/vmitsaras/Agent-Skills) | `4d97fd8af592be08ae16d072bcdb119fc89d8c9f` | MIT |
| [SkillMedev/skills](https://github.com/SkillMedev/skills) | `97a13607d669157a4a16d5ba79b77f208319f7b9` | MIT |
| [aws-solutions/konductor](https://github.com/aws-solutions/konductor) | `6b20f3bd21aa907ee50a0dfb6bd2f574aa904f69` | Apache-2.0 |
| [Chrike/coding-agent-skills](https://github.com/Chrike/coding-agent-skills) | `171fc9ff9ba854360575da9d857f41818ee1c5f8` | No published license |
| [provencher/codex-skills](https://github.com/provencher/codex-skills) | `8aa6c42b73781c905c55f8a1253a18127079ac21` | MIT |
| [Moeblack/subagent-orchestration-skill](https://github.com/Moeblack/subagent-orchestration-skill) | `c98d0e540e82e4b58e3de2bee7feee7222aa54ed` | MIT |
