FROM node:22-bookworm-slim AS app

ENV DEBIAN_FRONTEND=noninteractive \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends \
      openssl ca-certificates curl xz-utils gcc-mingw-w64-x86-64 \
    && rm -rf /var/lib/apt/lists/*

# Toolchains used by the build worker at runtime (Go for EXE/DLL, JDK for JAR).
ARG GO_VERSION=1.27.5
RUN curl -fsSL "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -o /tmp/go.tgz \
    && tar -C /usr/local -xzf /tmp/go.tgz && rm /tmp/go.tgz \
    && curl -fsSL "https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse" -o /tmp/jdk.tgz \
    && mkdir -p /opt/jdk && tar -C /opt/jdk --strip-components=1 -xzf /tmp/jdk.tgz && rm /tmp/jdk.tgz

ENV PATH="/usr/local/go/bin:/opt/jdk/bin:$PATH" \
    CC=x86_64-w64-mingw32-gcc \
    JAVA_HOME=/opt/jdk

WORKDIR /app

COPY package.json package-lock.json* ./
COPY prisma ./prisma
RUN npm ci --include=dev --no-audit --no-fund

COPY . .
RUN npx prisma generate && npm run build

# Warm the Go build cache with the heavy dependency graph (modernc/sqlite). Without this the first
# Build Now on a 0.1 vCPU instance spends minutes compiling dependencies alone.
RUN cd stub/windows && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -mod=vendor -trimpath \
      -o /tmp/warm.exe . && rm -f /tmp/warm.exe

# Bake the publicly linked installers into the image: containers are ephemeral, and compiling on
# the first ad click would blow the proxy timeout.
RUN mkdir -p /app/.storage && npx tsx scripts/prebuild-artifacts.ts || true

RUN mkdir -p /app/.storage
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000 3001
ENTRYPOINT ["/entrypoint.sh"]
