#!/usr/bin/env bash
set -euo pipefail

case "$(uname -s)" in
  Darwin)
    if ! command -v brew >/dev/null 2>&1; then
      printf 'Homebrew is required to install Tesseract on macOS.\n' >&2
      exit 1
    fi
    brew install tesseract tesseract-lang
    ;;
  Linux)
    if ! command -v apt-get >/dev/null 2>&1; then
      printf 'This installer supports Debian/Ubuntu Linux with apt-get.\n' >&2
      exit 1
    fi
    apt_command=()
    if (( EUID != 0 )); then
      if ! command -v sudo >/dev/null 2>&1; then
        printf 'sudo is required to install Tesseract on Linux.\n' >&2
        exit 1
      fi
      apt_command=(sudo)
    fi
    "${apt_command[@]}" apt-get update
    "${apt_command[@]}" apt-get install -y tesseract-ocr tesseract-ocr-por tesseract-ocr-eng
    ;;
  *)
    printf 'Unsupported operating system for Tesseract installation.\n' >&2
    exit 1
    ;;
esac

if ! command -v tesseract >/dev/null 2>&1; then
  printf 'Tesseract was installed but is not on PATH.\n' >&2
  exit 1
fi

languages="$(tesseract --list-langs 2>&1)"
for language in por eng; do
  if [[ $'\n'"${languages}"$'\n' != *$'\n'"${language}"$'\n'* ]]; then
    printf 'Tesseract language %s is unavailable.\n' "${language}" >&2
    exit 1
  fi
done
printf 'Tesseract and Portuguese/English language data are ready.\n'
