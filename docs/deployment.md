# Deployment guide

## Vercel

1. Import the FasalFlow repository into the existing Vercel project or confirm that the project is linked to the intended repository.
2. Select the Next.js preset and the project root containing `package.json`.
3. Use a supported Node.js version at or above 22.13, with `npm ci` for installation and `npm run build` for the build.
4. Confirm the production branch in the project settings. A push to that branch triggers a deployment when automatic deployments are enabled.
5. Review the deployment output and open the deployment URL. Check the welcome scene, marketplace and demo workspace.

Preview deployments can be created from feature branches. After reviewing a preview, merge the branch into the production branch to publish subsequent changes.

## Storage limits

Local development uses `.data/demo.sqlite`. On Vercel the demo uses the function's temporary directory. Temporary files can disappear and separate instances do not share them. Demo sessions and changes may therefore reset or fail to follow requests between instances.

For durable multi-user use, implement a managed database adapter against the PostgreSQL foundation in `supabase/schema.sql` and integrate the remaining production services. The schema alone does not switch the application to PostgreSQL.

## Release checklist

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Commit source, public assets, the lockfile and documentation. Local databases, build outputs and environment files are excluded from Git. Review the Vercel deployment result after each release.
