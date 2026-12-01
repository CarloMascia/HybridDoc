#!/bin/sh
set -eu

if [ -n "${CONTRACT_ADDRESS_FILE:-}" ]; then
  attempts=0
  while [ ! -s "$CONTRACT_ADDRESS_FILE" ]; do
    attempts=$((attempts + 1))
    if [ "$attempts" -ge 60 ]; then
      echo "Contract address file not found or empty: $CONTRACT_ADDRESS_FILE" >&2
      exit 1
    fi
    sleep 1
  done

  CONTRACT_ADDRESS="$(tr -d '\r\n' < "$CONTRACT_ADDRESS_FILE")"
  export CONTRACT_ADDRESS
fi

if [ -z "${CONTRACT_ADDRESS:-}" ]; then
  echo "CONTRACT_ADDRESS is not configured" >&2
  exit 1
fi

exec "$@"
