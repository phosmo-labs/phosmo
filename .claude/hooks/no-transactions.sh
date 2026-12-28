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
    # Looks only at the command a line runs, so a search or a commit message that mentions
    # one passes. First drops what can stand before it: variables, words that run another
    # command, and their options and numbers (`timeout -k 5 2m`, `nice -n 10`, `bash -lc`).
    {
      gsub(/["\047]/, "")
      while (sub(/^[ \t]*([A-Za-z_][A-Za-z0-9_]*=[^ \t]*|([^ \t]*\/)?(env|exec|nice|time|timeout|gtimeout|nohup|sudo|command|builtin|eval|xargs|caffeinate|stdbuf|unbuffer|script|watch|npx|bunx|vpx|(ba|z|da)?sh)|(vp|bun|npm|pnpm) (exec|x|dlx)|if|elif|while|until|then|do|else|!|-[^ \t]*|[0-9.]+[smhd]?|pipefail|KILL|TERM|INT|\/dev\/null)[ \t]+/, "")) {}
      sub(/^[ \t]*([^ \t]*\/)?/, "")
    }
    !/^(forge|cast)[ \t]/ { next }
    /--(rpc-url|fork-url)[= ]https?:\/\/(localhost|127\.0\.0\.1)([:\/ ]|$)/ { next }
    /eth_send(Raw)?Transaction/ { found = 1 }
    /[ \t]--(broadcast|resume)([ \t=]|$)/ { found = 1 }
    $1 == "cast" {
      # The first word that is neither an option nor the value of one.
      for (i = 2; i < NF && ($i ~ /^-/ || $(i - 1) ~ /^(-j|--threads|--jobs|--profile|--color)$/); i++) {}
      if (sends($i)) found = 1
      # Groups of commands, where only these read.
      if ($i ~ /^(erc20|tip20)(-token)?$/ && $(i + 1) !~ /^(balance|b|allowance|al|name|n|symbol|s|decimals|d|total-supply|ts|help|-.*)?$/) found = 1
      if ($i == "safe" && $(i + 1) !~ /^(simulate|list-delegates|help|-.*)?$/) found = 1
    }
    function sends(word) { return word ~ /^(send|s|publish|p|batch-send|bs)$/ }
    END { exit found }
  ' && exit 0

echo "Blocked: this would send a transaction. Agents only simulate (forge script without --broadcast) or use a local anvil node, named with --rpc-url http://127.0.0.1:8545. Give the user the command to run themselves: contracts/README.md, \"Deploying\"." >&2
exit 2
