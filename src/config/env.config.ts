import { log } from "@acdh-oeaw/lib";
import { createEnv } from "@acdh-oeaw/validate-env/astro";
import * as v from "valibot";

/**
 * Public variables are inlined at build time by `astro.config.ts`, and private variables are read from
 * `process.env` at runtime.
 *
 * Do not use the env object which `vite` provides on `import.meta` in this file: `astro` inlines the
 * values of private variables as well, and even mentioning it in a comment is enough to trigger that.
 */
function getEnvironment(): Record<string, unknown> {
	/** Not defined when this file is not processed by `vite`. */
	const publicEnv = typeof __PUBLIC_ENV__ === "undefined" ? {} : __PUBLIC_ENV__;
	const isServer = typeof document === "undefined";

	return isServer ? { ...process.env, ...publicEnv } : { ...publicEnv };
}

const environment = getEnvironment();

function createEnvironment() {
	return createEnv({
		environment,
		schemas: {
			system(input) {
				const Schema = v.object({
					NODE_ENV: v.optional(v.picklist(["development", "production", "test"]), "production"),
				});
				return v.parse(Schema, input);
			},
			private(input) {
				const Schema = v.object({
					KEYSTATIC_GITHUB_CLIENT_ID: v.optional(v.pipe(v.string(), v.nonEmpty())),
					KEYSTATIC_GITHUB_CLIENT_SECRET: v.optional(v.pipe(v.string(), v.nonEmpty())),
					KEYSTATIC_SECRET: v.optional(v.pipe(v.string(), v.nonEmpty())),
				});
				return v.parse(Schema, input);
			},
			public(input) {
				const Schema = v.object({
					PUBLIC_APP_BASE_PATH: v.optional(v.pipe(v.string(), v.nonEmpty())),
					PUBLIC_APP_BASE_URL: v.pipe(v.string(), v.url()),
					PUBLIC_BOTS: v.optional(v.picklist(["disabled", "enabled"]), "disabled"),
					PUBLIC_GOOGLE_SITE_VERIFICATION: v.optional(v.string()),
					PUBLIC_KEYSTATIC_GITHUB_APP_SLUG: v.optional(v.pipe(v.string(), v.nonEmpty())),
					PUBLIC_KEYSTATIC_GITHUB_REPO_NAME: v.optional(v.pipe(v.string(), v.nonEmpty())),
					PUBLIC_KEYSTATIC_GITHUB_REPO_OWNER: v.optional(v.pipe(v.string(), v.nonEmpty())),
					PUBLIC_KEYSTATIC_MODE: v.optional(v.picklist(["github", "local"]), "local"),
					PUBLIC_MATOMO_BASE_URL: v.optional(v.pipe(v.string(), v.url())),
					PUBLIC_MATOMO_ID: v.optional(
						v.pipe(v.string(), v.transform(Number), v.number(), v.integer(), v.minValue(1)),
					),
					PUBLIC_REDMINE_ID: v.pipe(
						v.string(),
						v.transform(Number),
						v.number(),
						v.integer(),
						v.minValue(1),
					),
				});
				return v.parse(Schema, input);
			},
		},
		validation: v.parse(
			v.optional(v.picklist(["disabled", "enabled", "public"]), "enabled"),
			environment.ENV_VALIDATION,
		),
	});
}

function handleError(error: unknown): never {
	if (error instanceof v.ValiError) {
		const message = "Invalid environment variables";

		// oxlint-disable-next-line typescript/no-explicit-any
		log.error(`${message}:`, v.flatten<any>(error.issues).nested);

		const validationError = new Error(message);
		delete validationError.stack;

		throw validationError;
	}

	throw error;
}

export const env = (() => {
	try {
		return createEnvironment();
	} catch (error) {
		return handleError(error);
	}
})();
