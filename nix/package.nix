{
  lib,
  runCommand,
  bun2nix,
  stdenv,
  version ? "dirty",
  ...
}: let
  src = lib.fileset.toSource {
    root = ../.;
    fileset = lib.fileset.difference (lib.fileset.gitTracked ../.) ./.;
  };
  lockSrc = lib.fileset.toSource {
    root = ../.;
    fileset = lib.fileset.unions [../bun.lock ../package.json];
  };
  bunNix = runCommand "bun.nix" {nativeBuildInputs = [bun2nix];} ''
    cd ${lockSrc}
    bun2nix -o $out
  '';
in
  # https://github.com/nix-community/bun2nix/blob/0f2a1f0b6f42cebe3b149bf62d38754c5e0e9729/templates/nextjs/default.nix
  bun2nix.writeBunApplication {
    pname = "psychonaut-website";
    inherit version src;

    bunInstallFlags =
      # nextjs relies on platform specific bun instances
      [
        "--cpu=*"
      ]
      # darwin builds want symlinks instead of hardlinks for nextjs
      ++ lib.optionals stdenv.hostPlatform.isDarwin [
        "--linker=isolated"
        "--backend=symlink"
      ];

    # nextjs needs to bind to a port during the build process
    __darwinAllowLocalNetworking = true;

    # prerendering needs API_KEY and network access to the API,
    # neither of which is available in the sandbox. pages are rendered at runtime.
    buildPhase = ''
      runHook preBuild
      NODE_ENV=production bun run build --experimental-build-mode compile
      runHook postBuild
    '';

    # ship only the standalone output, like the Dockerfile does. the default installPhase
    # copies the current directory, so assemble the standalone tree and switch into it
    preInstall = ''
      if [ -d public ]; then
        cp -r public .next/standalone/public
      fi
      cp -r .next/static .next/standalone/.next/static
      cd .next/standalone
    '';

    # next writes its runtime cache (fetch cache, optimized images) into .next/cache, which is
    # read-only in the store. point it at the CacheDirectory of the module's service.
    # a symlink instead of a bind mount, because with DynamicUser systemd makes the directory
    # writable through an id mapped mount at exactly this path, which a bind mount would bypass
    postInstall = ''
      rm -rf "$out/share/$pname/.next/cache"
      ln -s /var/cache/psychonaut-website "$out/share/$pname/.next/cache"
    '';

    startScript = ''
      exec bun server.js
    '';

    # sharp (used by next/image) ships prebuilt binaries linked against libstdc++
    runtimeEnv.LD_LIBRARY_PATH = lib.makeLibraryPath [stdenv.cc.cc.lib];

    bunDeps = bun2nix.fetchBunDeps {
      inherit bunNix;
    };

    meta.mainProgram = "psychonaut-website";
  }
