import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { retain } from "alchemy/RemovalPolicy";
import * as Effect from "effect/Effect";

const DOMAIN = "bkase.app";
const SUBDOMAIN = "raohe.bkase.app";

export default Alchemy.Stack(
  "realistic-raohe",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const zone = yield* Cloudflare.Zone.Zone("BkaseApp", {
      name: DOMAIN,
    }).pipe(adopt(true), retain());

    const site = yield* Cloudflare.Website.StaticSite("RaoheSite", {
      command: "npm run build:web",
      outdir: "dist-web",
      domain: {
        name: SUBDOMAIN,
        zone,
      },
      memo: {
        // The build compiles the Blood engine to raohe.wasm, so its sources and
        // compiler settings are inputs just like the browser host.
        include: [
          "index.html",
          "package.json",
          "vite.config.js",
          "tools/blood.mjs",
          "engine/package.blood",
          "engine/src/**",
          "src/**",
          "public/**",
        ],
        lockfile: true,
      },
    });

    return {
      url: site.url,
      workerName: site.workerName,
      zoneId: zone.zoneId,
      zoneStatus: zone.status,
      nameServers: zone.nameServers,
    };
  }),
);
