#!/bin/bash
# A path ending in .sh is a script of the checks; anything else is a command with its arguments.
[[ ${1:-} == *.sh ]] && exec bash "$@"
exec "$@"
