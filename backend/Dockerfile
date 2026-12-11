# Build stage
FROM golang:1.23-alpine AS build
WORKDIR /src
RUN apk add --no-cache git
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/server ./cmd/server && \
    CGO_ENABLED=0 go build -o /out/seed ./cmd/seed && \
    CGO_ENABLED=0 go build -o /out/seed-gemini ./cmd/seed-gemini

# Runtime stage
FROM alpine:3.20
RUN apk add --no-cache bash
RUN adduser -D app
USER app
COPY --from=build /out/server /usr/local/bin/server
COPY --from=build /out/seed /usr/local/bin/seed
COPY --from=build /out/seed-gemini /usr/local/bin/seed-gemini
COPY seed /app/seed
WORKDIR /app
EXPOSE 8080
CMD ["server"]
