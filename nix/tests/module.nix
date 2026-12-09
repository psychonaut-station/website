{
  pkgs,
  module,
}:
pkgs.testers.runNixOSTest {
  name = "psychonaut-website";

  nodes.machine = {
    lib,
    config,
    ...
  }: {
    imports = [module];

    services.psychonaut-website = {
      enable = true;
      productionUrl = "https://website.test";
      cdnUrl = "https://cdn.test";
      apiUrl = "https://api.test";
      # written by the test script, so the service can be started with different contents
      credentialsFile = "/run/psychonaut-website.env";
    };

    systemd.services.psychonaut-website = {
      # started by the test script once the credentials file is in place
      wantedBy = lib.mkForce [];
      # writes through .next/cache as the service user, inside the service's sandbox, like next does
      serviceConfig.ExecStartPost = "${pkgs.coreutils}/bin/touch ${config.services.psychonaut-website.package}/share/psychonaut-website/.next/cache/probe";
    };

    environment.systemPackages = [pkgs.curl];
  };

  testScript = ''
    machine.wait_for_unit("multi-user.target")

    with subtest("refuses to start with missing credentials"):
        machine.succeed("install -m 0400 /dev/null /run/psychonaut-website.env")
        machine.succeed("echo API_KEY=test > /run/psychonaut-website.env")
        machine.succeed("systemctl start psychonaut-website")
        machine.wait_until_succeeds(
            "journalctl -u psychonaut-website | grep 'NEXTAUTH_SECRET is not set'"
        )
        machine.succeed("systemctl stop psychonaut-website")

    with subtest("starts with all credentials"):
        machine.succeed(
            "cat > /run/psychonaut-website.env <<EOF\n"
            "API_KEY=test\n"
            "NEXTAUTH_SECRET=test\n"
            "AUTH_DISCORD_ID=test\n"
            "AUTH_DISCORD_SECRET=test\n"
            "VERIFY_WEBHOOK_URL=https://webhook.test\n"
            "EOF"
        )
        machine.succeed("systemctl start psychonaut-website")
        machine.wait_for_unit("psychonaut-website.service")
        machine.wait_for_open_port(3000)

    with subtest("serves requests with the configured environment"):
        robots = machine.succeed("curl -sSf http://127.0.0.1:3000/robots.txt")
        assert "Sitemap: https://website.test/sitemap.xml" in robots, robots
        machine.succeed("curl -sSf -o /dev/null http://127.0.0.1:3000/favicon.ico")

    with subtest("runs as a dynamic user"):
        pid = machine.succeed("systemctl show -P MainPID psychonaut-website").strip()
        user = machine.succeed(f"ps -o user= -p {pid}").strip()
        assert user == "psychonaut-website", user
        # dynamic users are not in /etc/passwd, they are resolved by nss-systemd while the unit runs
        machine.fail("grep -q '^psychonaut-website:' /etc/passwd")
        # the credentials file stays readable by root only, systemd reads it before dropping privileges
        machine.succeed("test $(stat -c %U:%a /run/psychonaut-website.env) = root:400")

    with subtest("cache directory is writable inside the service"):
        machine.succeed("test -f /var/cache/private/psychonaut-website/probe")

    with subtest("cache survives a restart"):
        machine.succeed("rm /var/cache/private/psychonaut-website/probe")
        machine.succeed("touch /var/cache/private/psychonaut-website/kept")
        machine.succeed("systemctl restart psychonaut-website")
        machine.wait_for_open_port(3000)
        machine.succeed("test -f /var/cache/private/psychonaut-website/kept")
        machine.succeed("test -f /var/cache/private/psychonaut-website/probe")
  '';
}
