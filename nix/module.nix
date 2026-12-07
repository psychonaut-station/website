{
  lib,
  config,
  pkgs,
  ...
}: let
  inherit (lib) mkEnableOption mkOption mkIf types;
  cfg = config.services.psychonaut-website;

  defaultUser = "psychonaut-website";

  requiredCredentials = [
    "API_KEY"
    "NEXTAUTH_SECRET"
    "AUTH_DISCORD_ID"
    "AUTH_DISCORD_SECRET"
    "VERIFY_WEBHOOK_URL"
  ];

  # fail early with a clear message instead of next starting with a missing secret
  startScript = pkgs.writeShellScript "psychonaut-website-start" ''
    # replaces the key generated at build time, which is readable by anyone from the nix store
    # a fresh key on every start is fine since there is only one instance
    if [ -z "''${NEXT_SERVER_ACTIONS_ENCRYPTION_KEY:-}" ]; then
      export NEXT_SERVER_ACTIONS_ENCRYPTION_KEY="$(${pkgs.coreutils}/bin/head -c 32 /dev/urandom | ${pkgs.coreutils}/bin/base64)"
    fi

    ${lib.concatMapStrings (name: ''
        if [ -z "''${${name}:-}" ]; then
          echo "${name} is not set, add it to ${cfg.credentialsFile}" >&2
          missing=1
        fi
      '')
      requiredCredentials}
    if [ -n "$missing" ]; then
      exit 1
    fi

    exec ${lib.getExe cfg.package}
  '';
in {
  options = {
    services.psychonaut-website = {
      enable = mkEnableOption "psychonaut-website service";

      package = mkOption {
        type = types.package;
        description = "The psychonaut-website package to run. Defaults to the package built by this flake.";
      };

      user = mkOption {
        type = types.str;
        default = defaultUser;
        description = ''
          The user to run the service as. The user is created only when this is left at the default,
          otherwise it has to be defined elsewhere.
        '';
      };

      group = mkOption {
        type = types.str;
        default = defaultUser;
        description = ''
          The group to run the service as. The group is created only when this is left at the default,
          otherwise it has to be defined elsewhere.
        '';
      };

      hostname = mkOption {
        type = types.str;
        default = "0.0.0.0";
        description = "The hostname to bind the service to.";
      };

      port = mkOption {
        type = types.port;
        default = 3000;
        description = "The port to bind the service to. Must be 1024 or higher, the service runs without capabilities.";
      };

      productionUrl = mkOption {
        type = types.str;
        description = "The production URL of the service.";
      };

      cdnUrl = mkOption {
        type = types.str;
        description = "The url of the CDN to be used by the service.";
      };

      apiUrl = mkOption {
        type = types.str;
        description = "The url of the API to be used by the service.";
      };

      credentialsFile = mkOption {
        type = types.str;
        example = "/run/secrets/psychonaut-website.env";
        description = ''
          Absolute path to the environment file containing credentials for the service.
          Required environment variables:
          ${lib.concatMapStrings (name: "  - ${name}\n") requiredCredentials}
        '';
      };
    };
  };

  config = mkIf cfg.enable {
    assertions = [
      {
        assertion = lib.hasPrefix "/" cfg.credentialsFile;
        message = "services.psychonaut-website.credentialsFile must be an absolute path.";
      }
      {
        assertion = cfg.port >= 1024;
        message = "services.psychonaut-website.port must be 1024 or higher, the service cannot bind privileged ports.";
      }
    ];

    users.users = mkIf (cfg.user == defaultUser) {
      ${defaultUser} = {
        isSystemUser = true;
        group = cfg.group;
      };
    };
    users.groups = mkIf (cfg.group == defaultUser) {
      ${defaultUser} = {};
    };

    systemd.services.psychonaut-website = {
      description = "Psychonaut Website";
      wantedBy = ["multi-user.target"];
      wants = ["network-online.target"];
      after = ["network-online.target"];
      environment = {
        NODE_ENV = "production";
        HOSTNAME = cfg.hostname;
        PORT = toString cfg.port;
        PRODUCTION_URL = cfg.productionUrl;
        CDN_URL = cfg.cdnUrl;
        API_URL = cfg.apiUrl;
        NEXTAUTH_URL = cfg.productionUrl;
        SERVER_GITHUB = "https://github.com/psychonaut-station/PsychonautStation";
        NEXT_TELEMETRY_DISABLED = "1";
      };
      serviceConfig = {
        User = cfg.user;
        Group = cfg.group;
        ExecStart = startScript;
        Restart = "on-failure";
        RestartSec = "10s";
        EnvironmentFile = cfg.credentialsFile;

        # .next/cache is an empty read-only directory in the package
				# mount the writable cache directory over it
        CacheDirectory = "psychonaut-website";
        CacheDirectoryMode = "0700";
        BindPaths = ["/var/cache/psychonaut-website:${cfg.package}/share/psychonaut-website/.next/cache"];

        # hardening
        # MemoryDenyWriteExecute is left out on purpose, bun's JIT needs W+X memory
        CapabilityBoundingSet = "";
        AmbientCapabilities = "";
        NoNewPrivileges = true;
        PrivateTmp = true;
        PrivateDevices = true;
        PrivateUsers = true;
        ProtectSystem = "strict";
        ProtectHome = true;
        ProtectHostname = true;
        ProtectClock = true;
        ProtectKernelTunables = true;
        ProtectKernelModules = true;
        ProtectKernelLogs = true;
        ProtectControlGroups = true;
        ProtectProc = "invisible";
        # AF_NETLINK is needed because next calls getifaddrs on startup
        RestrictAddressFamilies = ["AF_INET" "AF_INET6" "AF_UNIX" "AF_NETLINK"];
        RestrictNamespaces = true;
        RestrictRealtime = true;
        RestrictSUIDSGID = true;
        LockPersonality = true;
        RemoveIPC = true;
        SystemCallArchitectures = "native";
        SystemCallFilter = ["@system-service" "~@privileged"];
        SystemCallErrorNumber = "EPERM";
        UMask = "0077";
      };
    };
  };
}
