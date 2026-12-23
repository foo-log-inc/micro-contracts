// ssot-contracts で解決した契約から生成。
export const methods = ["get","post","put","patch","delete"] as const;
export const operationExtensions: readonly string[] = ["x-micro-contracts-service","x-micro-contracts-method","x-micro-contracts-published","x-micro-contracts-non-exportable","x-micro-contracts-depend-on"];
export const publicationMarkers: readonly string[] = ["x-private","x-micro-contracts-non-exportable"];
export const configKeys = {
  "defaults": {
    "contract": {
      "output": null,
      "serviceTemplate": null
    },
    "contractPublic": {
      "output": null
    },
    "server": {
      "output": null,
      "template": null,
      "servicesPath": null
    },
    "frontend": {
      "output": null,
      "template": null,
      "client": null,
      "service": null
    },
    "overlays": {
      "shared": null,
      "collision": null
    },
    "outputs": {
      "*": {
        "preset": null,
        "server": null,
        "output": null,
        "template": null,
        "overwrite": null,
        "condition": null,
        "enabled": null,
        "config": null
      }
    }
  },
  "modules": {
    "*": {
      "openapi": null,
      "screen": null,
      "contract": {
        "output": null,
        "serviceTemplate": null
      },
      "contractPublic": {
        "output": null
      },
      "server": {
        "output": null,
        "template": null,
        "servicesPath": null,
        "enabled": null
      },
      "frontend": {
        "output": null,
        "template": null,
        "client": null,
        "service": null,
        "enabled": null
      },
      "overlays": null,
      "outputs": {
        "*": {
          "preset": null,
          "server": null,
          "output": null,
          "template": null,
          "overwrite": null,
          "condition": null,
          "enabled": null,
          "config": null
        }
      },
      "dependsOn": null
    }
  }
};
