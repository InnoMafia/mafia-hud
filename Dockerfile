FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
LABEL org.opencontainers.image.source="https://github.com/InnoMafia/mafia-hud"
ENV XDG_DATA_HOME=/tmp/data XDG_CONFIG_HOME=/tmp/config
COPY Caddyfile /etc/caddy/Caddyfile
COPY public/ /srv/hud/
USER 65532:65532
EXPOSE 8080
