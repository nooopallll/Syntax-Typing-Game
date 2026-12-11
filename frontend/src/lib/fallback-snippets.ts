import type { Snippet } from '../types'

export const fallbackSnippets: Snippet[] = [
  {
    id: 'go-hello-01',
    language: 'go',
    difficulty: 'medium',
    title: 'main.go',
    code: `package main

import "fmt"

func main() {
    name := "world"
    fmt.Println("Hello,", name)
}
`,
  },
  {
    id: 'go-http-handler-01',
    language: 'go',
    difficulty: 'medium',
    title: 'handler.go',
    code: `package httpserver

import (
    "encoding/json"
    "net/http"
)

type User struct {
    ID   int    \`json:"id"\`
    Name string \`json:"name"\`
}

func Handler(w http.ResponseWriter, r *http.Request) {
    user := User{ID: 1, Name: "ada"}
    json.NewEncoder(w).Encode(user)
}
`,
  },
  {
    id: 'go-stats-top-01',
    language: 'go',
    difficulty: 'medium',
    title: 'top.go',
    code: `package stats

func Top[T comparable](items []T, limit int) []T {
    counts := make(map[T]int)
    for _, item := range items {
        counts[item]++
    }
    seen := make([]T, 0, limit)
    for item := range counts {
        if len(seen) < limit {
            seen = append(seen, item)
        }
    }
    return seen
}
`,
  },
  {
    id: 'ts-add-01',
    language: 'typescript',
    difficulty: 'medium',
    title: 'add.ts',
    code: `function add(a: number, b: number): number {
  return a + b;
}

const result = add(2, 3);
console.log(result);
`,
  },
  {
    id: 'ts-task-filter-01',
    language: 'typescript',
    difficulty: 'medium',
    title: 'task-filter.ts',
    code: `interface Task {
  id: number;
  title: string;
  done: boolean;
}

function filterPending(tasks: Task[]): Task[] {
  return tasks.filter((task) => !task.done);
}

export default filterPending;
`,
  },
  {
    id: 'py-greet-01',
    language: 'python',
    difficulty: 'medium',
    title: 'greet.py',
    code: `def greet(name):
    message = "Hi, " + name
    return message

print(greet("world"))
`,
  },
  {
    id: 'py-top-words-01',
    language: 'python',
    difficulty: 'medium',
    title: 'top_words.py',
    code: `from collections import Counter

def top_words(text, limit=3):
    words = text.lower().split()
    counts = Counter(words)
    ranked = counts.most_common(limit)
    return [word for word, _ in ranked]
`,
  },
  {
    id: 'sql-runs-01',
    language: 'sql',
    difficulty: 'medium',
    title: 'runs.sql',
    code: `SELECT users.id,
       users.name,
       COUNT(runs.id) AS total_runs
FROM users
LEFT JOIN runs ON runs.user_id = users.id
GROUP BY users.id, users.name
ORDER BY total_runs DESC
LIMIT 10;
`,
  },
  {
    id: 'bash-deploy-01',
    language: 'bash',
    difficulty: 'medium',
    title: 'deploy.sh',
    code: `#!/bin/bash
set -euo pipefail

targets=("api" "worker")

for target in "\${targets[@]}"; do
  echo "deploying \${target}"
  docker build -t "app/\${target}" "./\${target}"
done
`,
  },
  {
    id: 'bash-backup-01',
    language: 'bash',
    difficulty: 'medium',
    title: 'backup.sh',
    code: `#!/bin/bash
set -eu

stamp=$(date +%Y%m%d)
archive="/tmp/backup-\${stamp}.tar.gz"

tar -czf "\${archive}" ./data
echo "wrote \${archive}"
`,
  },
  {
    id: 'js-fetch-01',
    language: 'javascript',
    difficulty: 'medium',
    title: 'fetch-user.js',
    code: `async function loadUser(id) {
  const res = await fetch("/api/users/" + id);
  if (!res.ok) {
    throw new Error("request failed");
  }
  return res.json();
}

loadUser(7).then(console.log);
`,
  },
  {
    id: 'js-filter-01',
    language: 'javascript',
    difficulty: 'medium',
    title: 'filter-active.js',
    code: `const users = [
  { name: "ada", active: true },
  { name: "linus", active: false },
];

const activeNames = users
  .filter((user) => user.active)
  .map((user) => user.name);

console.log(activeNames);
`,
  },
  {
    id: 'dockerfile-build-01',
    language: 'dockerfile',
    difficulty: 'medium',
    title: 'Dockerfile',
    code: `FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/app ./cmd/server

FROM alpine:3.20
COPY --from=build /out/app /usr/local/bin/app
CMD ["app"]
`,
  },
  {
    id: 'yaml-compose-01',
    language: 'yaml',
    difficulty: 'medium',
    title: 'compose.yml',
    code: `services:
  api:
    image: app/api:1.0
    ports:
      - "8080:8080"
    environment:
      LOG_LEVEL: info
    depends_on:
      - db
  db:
    image: postgres:16-alpine
`,
  },
  {
    id: 'json-config-01',
    language: 'json',
    difficulty: 'medium',
    title: 'tsconfig.json',
    code: `{
  "compilerOptions": {
    "target": "ES2022",
    "strict": true,
    "module": "ESNext",
    "moduleResolution": "bundler"
  },
  "include": ["src"]
}
`,
  },
  {
    id: 'html-form-01',
    language: 'html',
    difficulty: 'medium',
    title: 'form.html',
    code: `<form action="/login" method="post">
  <label for="user">Username</label>
  <input id="user" name="user" required />

  <label for="pass">Password</label>
  <input id="pass" name="pass" type="password" required />

  <button type="submit">Sign in</button>
</form>
`,
  },
  {
    id: 'css-grid-01',
    language: 'css',
    difficulty: 'medium',
    title: 'layout.css',
    code: `.shell {
  display: grid;
  grid-template-columns: 48px 1fr;
  grid-template-rows: 35px 1fr 22px;
  height: 100vh;
}

.shell > aside {
  overflow-y: auto;
  border-right: 1px solid #3c3c3c;
}
`,
  },
  {
    id: 'rust-result-01',
    language: 'rust',
    difficulty: 'medium',
    title: 'parse.rs',
    code: `pub fn parse_port(raw: &str) -> Result<u16, String> {
    let port: u16 = raw
        .trim()
        .parse()
        .map_err(|_| format!("invalid port: {}", raw))?;

    if port == 0 {
        return Err("port must be positive".to_string());
    }
    Ok(port)
}
`,
  },
  {
    id: 'java-stack-01',
    language: 'java',
    difficulty: 'medium',
    title: 'Stack.java',
    code: `import java.util.ArrayList;

public class Stack<T> {
    private final ArrayList<T> items = new ArrayList<>();

    public void push(T value) {
        items.add(value);
    }

    public T pop() {
        return items.remove(items.size() - 1);
    }
}
`,
  },
  {
    id: 'c-duplicate-01',
    language: 'c',
    difficulty: 'medium',
    title: 'duplicate.c',
    code: `#include <stdlib.h>
#include <string.h>

char *duplicate(const char *src) {
    size_t len = strlen(src);
    char *out = malloc(len + 1);
    if (out == NULL) {
        return NULL;
    }
    memcpy(out, src, len + 1);
    return out;
}
`,
  },
]
