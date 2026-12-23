# Practice session feedback

[Open the exercise](https://useheadroom.vercel.app/try/). The exercise uses the app's deposit calculation with a fresh sample studio. A tester can close the dialog at any point and choose **Give feedback**. No feedback request runs until they press **Send feedback**.

The form asks whether the participant pays contractors in USDC (they can decline to say), usefulness from 1 to 5, the hardest part and whether they would use it again. It includes the last step reached. An unchecked option lets them share elapsed seconds from opening the deposit flow and the number of amounts above the limit. Timing stops on completion or opening the form. The added bill itself does not count as an error.

## Read and interpret responses

In the Cloudflare dashboard, open Workers KV and select **headroom-demo-feedback**. Each key starting with `v1/` is one submission. Only account members with appropriate access can read stored responses. The endpoint has no public read operation. Records expire after 30 days. The worker does not save IP addresses, wallet addresses, names, bill details or persistent identifiers. Network providers process ordinary request metadata.

Count submissions, not unique people. Responses are voluntary and unverified. Repeated or automated submissions are possible. A person who leaves without sending feedback is absent from this data. Report the denominator for each measure, separate participants who pay contractors from other respondents and keep observed user tests separate from these replies. A stated intention to use the app again does not establish retention.

## Maintain the endpoint

The Worker accepts only structured JSON from the production origin. Origin checks help with browser requests but cannot authenticate a person. Run `node --test feedback/test.mjs` from the repository root to check validation, privacy restrictions and storage expiry against an in-memory stand-in. Browser automation should intercept the feedback request to avoid creating test responses. The production worker configuration is in `wrangler.jsonc`. A different deployment needs its own KV namespace, origin and client endpoint.
