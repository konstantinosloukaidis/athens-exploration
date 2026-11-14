docker-compose -f compose.yaml -f compose.local.yaml down --volumes
docker-compose -f compose.yaml -f compose.local.yaml up -d
docker-compose -f compose.yaml -f compose.local.yaml logs -f
