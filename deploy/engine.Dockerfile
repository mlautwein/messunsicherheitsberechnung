# Multi-stage: .NET SDK build -> slim aspnet runtime.
# Engine binds to 0.0.0.0 inside the container (ENGINE_HOST_BIND) so nginx
# can reach it over the Docker bridge network. Default outside containers
# remains 127.0.0.1 (unchanged in HttpHost.cs).

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY Directory.Build.props .
COPY src/Messunsicherheit.Domain/Messunsicherheit.Domain.csproj                        src/Messunsicherheit.Domain/
COPY src/Messunsicherheit.Application/Messunsicherheit.Application.csproj              src/Messunsicherheit.Application/
COPY src/Messunsicherheit.Infrastructure/Messunsicherheit.Infrastructure.csproj        src/Messunsicherheit.Infrastructure/
COPY src/Messunsicherheit.Engine.Host/Messunsicherheit.Engine.Host.csproj              src/Messunsicherheit.Engine.Host/
RUN dotnet restore src/Messunsicherheit.Engine.Host/Messunsicherheit.Engine.Host.csproj

COPY src/ src/
COPY data/ data/
RUN dotnet publish src/Messunsicherheit.Engine.Host/Messunsicherheit.Engine.Host.csproj \
    -c Release --no-restore -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/publish .
COPY data/formulas ./data/formulas

ENV ENGINE_HOST_BIND=0.0.0.0
ENV ENGINE_HOST_HTTP_PORT=5217

EXPOSE 5217

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -sf http://localhost:${ENGINE_HOST_HTTP_PORT}/health || exit 1

USER app
ENTRYPOINT ["dotnet", "engine.dll", \
            "--formula-dir", "./data/formulas"]
