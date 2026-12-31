FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
LABEL org.opencontainers.image.source="https://github.com/InnoMafia/mafia-hud"
ENV XDG_DATA_HOME=/tmp/data XDG_CONFIG_HOME=/tmp/config
COPY Caddyfile /etc/caddy/Caddyfile
COPY public/ /srv/hud/
RUN grep -nEi '·|•|‧|∙|⋅|・|●|◦|⦁|[[:blank:]]\.[[:blank:]]|&(middot|bull|bullet|centerdot|sdot|#0*(183|8226|8231|8729|8901)|#x0*(b7|2022|2027|2219|22c5));|\\(u|x)?0*(b7|2022|2027|2219|22c5)\b' /srv/hud/hud/*.html /srv/hud/hud/*.js /srv/hud/hud/*.css && { echo 'Remove dot separators from HUD labels'; exit 1; } || test $? -eq 1
USER 65532:65532
EXPOSE 8080
