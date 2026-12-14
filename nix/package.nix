{
  lib,
  runCommand,
  bun2nix,
  stdenv,
  coreutils,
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
  bun2nix.writeBunApplication rec {
    pname = "psychonaut-website";
    inherit version src;

    # nextjs relies on platform specific bun instances
    bunInstallFlags = ["--cpu=*"];

    # prerendering needs environment variables and network access, neither of which is available
    # in the sandbox. pages are rendered at runtime.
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

    # the cache is not shipped, the start script points .next/cache at a writable directory
    postInstall = ''
      rm -rf "$out/share/$pname/.next/cache"
    '';

    # next writes into .next/cache and .next/server/app at runtime. every start builds a fresh tree
    # in the runtime directory, with writable directories and files symlinked to the store
    startScript = ''
      runtime="''${RUNTIME_DIRECTORY:-''${XDG_RUNTIME_DIR:+$XDG_RUNTIME_DIR/${pname}}}"
      cache="''${CACHE_DIRECTORY:-''${XDG_CACHE_HOME:-''${HOME:-}/.cache}/${pname}}"

      if [ -z "$runtime" ] || [ "$cache" = "/.cache/${pname}" ]; then
        echo "no runtime or cache directory set, exiting" >&2
        exit 1
      fi

      src="$PWD"
      dst="$runtime/app"

      (umask 077 && mkdir -p "$runtime" "$cache")
      rm -rf "$dst"
      mkdir "$dst"

      cp -rs --no-preserve=mode "$src/.next" "$dst/.next"
      ln -s "$cache" "$dst/.next/cache"

      # a symlink would make server.js chdir into the store
      cp "$src/server.js" "$dst/server.js"

      ln -s "$src/package.json" "$src/node_modules" "$dst/"
      if [ -d "$src/public" ]; then
        ln -s "$src/public" "$dst/public"
      fi

      exec bun --cwd="$dst" server.js
    '';

    runtimeInputs = [coreutils];

    # sharp (used by next/image) ships prebuilt binaries linked against libstdc++
    runtimeEnv.LD_LIBRARY_PATH = lib.makeLibraryPath [stdenv.cc.cc.lib];

    bunDeps = bun2nix.fetchBunDeps {
      inherit bunNix;
    };

    meta = {
      mainProgram = pname;
      # the darwin specific bun install flags and sandbox settings are not maintained
      platforms = lib.platforms.linux;
    };
  }
