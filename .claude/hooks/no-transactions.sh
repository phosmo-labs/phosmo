#!/bin/sh
# Stops an agent from sending a transaction with Foundry: deploying and paying is for a
# person, in their own terminal. A node on this machine (anvil) is fine when the command
# names it. It catches slips, not someone who hides a command on purpose. Set up in
# .claude/settings.json.

# One command per line, continued lines joined, so that the address of one command
# doesn't excuse another.
jq -r '.tool_input.command // ""' |
  awk '{ if (sub(/\\$/, " ")) printf "%s", $0; else print }' |
  tr ';|&(){}`' '\n\n\n\n\n\n\n\n' |
  awk '
    # Looks only at what a line starts with, so a search or a commit message that
    # mentions a command passes. First drops variables and words like `time` before it.
    {
      while (sub(/^[ \t]*([A-Za-z_][A-Za-z0-9_]*=[^ \t]*|env|exec|nice|time|sudo|command|then|do|else|!)[ \t]+/, "")) {}
      sub(/^[ \t]*(ba|z)?sh[ \t]+-[a-z]*c[ \t]+/, "")
      gsub(/["\047]/, "")
      sub(/^[ \t]*([^ \t]*\/)?/, "")
    }
    !/^(forge|cast)[ \t]/ { next }
    /--(rpc-url|fork-url)[= ]https?:\/\/(localhost|127\.0\.0\.1)([:\/ ]|$)/ { next }
    /^forge[ \t]+(script|create)[ \t].*--(broadcast|resume)/ { found = 1 }
    /^cast[ \t]+(send|s|publish|p|batch-send|bs)([ \t]|$)/ { found = 1 }
    /eth_send(Raw)?Transaction/ { found = 1 }
    END { exit found }
  ' && exit 0

echo "Blocked: this would send a transaction. Agents only simulate (forge script without --broadcast) or use a local anvil node, named with --rpc-url http://127.0.0.1:8545. Give the user the command to run themselves: contracts/README.md, \"Deploying\"." >&2
exit 2
