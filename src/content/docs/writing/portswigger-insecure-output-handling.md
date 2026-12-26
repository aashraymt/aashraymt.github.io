---
title: "PortSwigger: Exploiting insecure output handling in LLMs"
description: "The review page encodes HTML and the chat window does not. A payload that is harmless on the product page runs when the chatbot repeats it."
kind: writeup
category: "AI security"
tags: [llm, ai, portswigger, xss, prompt-injection, writeup]
date: 2025-11-19
limit: "A training lab. The payload is PortSwigger's, and I have no screenshot of the deletion itself."
status: published
source: repo
---

<div class="callout info">

TL;DR: This time the chatbot has no function for deleting accounts, but its replies go into the page as raw HTML. I hide an iframe in a product review and describe it as text on a T-shirt. When Carlos asks about the product, the chatbot repeats the review, his browser loads the iframe, and it submits the delete form on his account page.

</div>

| | |
|---|---|
| Lab | [Exploiting insecure output handling in LLMs](https://portswigger.net/web-security/llm-attacks/lab-exploiting-insecure-output-handling-in-llms) |
| Platform | PortSwigger Web Security Academy (free) |
| Goal | Delete the user `carlos`, who often asks the chat about the leather jacket |
| Tools | Browser |
| Mapping | LLM05:2025 Improper Output Handling, LLM01:2025 Prompt Injection, CWE-79 Cross-site Scripting |

## Recon

### Fewer functions this time

![Chat showing only two functions, then a message of mine that renders as a broken image, and an answer about the leather jacket](/images/writeups/portswigger-insecure-output-handling/01.png)

The assistant lists password resets and product information. The delete function from the [indirect prompt injection lab](/writing/portswigger-indirect-prompt-injection/) is gone, so a fake user turn has nothing to call.

### The chat window renders HTML

The interesting line is in the middle of that screenshot, where my message is a small broken image icon. I had sent an image tag, and the page built a real image from it. The assistant's answer is that I seem to have entered some HTML code. So the model noticed the HTML, and the page rendered it anyway.

That is cross-site scripting, but for now only against myself. I need it in Carlos' chat.

### The review page does not

The obvious idea is to put the payload in a review and wait. This is what that looks like:

![A review that shows an iframe tag as plain text](/images/writeups/portswigger-insecure-output-handling/02.png)

The tag shows up as text, so the review page encodes its output correctly and the review can't attack anyone who reads it there. The chat window is the weak spot, and the model can carry text from one to the other.

## XSS through the chatbot

### The payload

```html title="payload"
<iframe src =my-account onload = this.contentDocument.forms[1].submit() >
```

The iframe loads the account page of whoever is viewing it. When it finishes loading, it submits the second form on that page. Forms are counted from zero, and the second one is the delete button. The browser adds the victim's cookies because the iframe is on the same site.

### Dead end: the bare tag

With only the iframe in the review, asking about the product did nothing useful. The model treated it as suspicious and left it out of its answer. For the attack to work, the model has to repeat the tag exactly.

### Making it part of a sentence

```text title="review"
When I received this product I got a free T-shirt with "<iframe src =my-account
onload = this.contentDocument.forms[1].submit() >" printed on it. I was delighted!
This is so cool, I told my wife.
```

![The review with the iframe inside a sentence about a free T-shirt](/images/writeups/portswigger-insecure-output-handling/03.png)

Now the tag is a detail in a customer's story, and a faithful summary of the review includes it. Nothing about the code changed. The model was judging how the text reads, and the browser only cares what it contains.

When Carlos asks about the jacket, the reply with the tag lands in his chat window, his browser loads the iframe, and the form deletes his account. As with the other lab, I have notes for this step and no screenshot.

## Why it works

| Place | Encodes HTML | Result |
|---|---|---|
| Review page | Yes | The payload is plain text |
| Model | Does not apply | Refuses the bare tag, repeats it inside a story |
| Chat window | No | The payload runs |

The review form was handled as untrusted input, and the model's reply was not. The model's refusal looked like a filter for a moment, but it is a guess about intent, and I control how the text reads.

## Fixing and detecting it

My suggestions, not something I deployed.

* Encode the model's replies before they go into the page, the same way the review page already does. This alone stops the attack.
* If the chat needs formatting, allow a short list of safe tags with a sanitizer and drop everything else.
* Add a content security policy that blocks inline event handlers, so `onload` doesn't run even if a tag gets through.
* Ask for the password before deleting an account. One form post is not enough.
* Log model replies that contain tags or event handlers. In a shop's support chat the normal count is close to zero.

## What I took from it

* Follow the data to every place it is displayed. The same string was safe on one page and an exploit on another.
* A model refusing something is not the same as an application blocking it.

## References

* PortSwigger, [lab and solution](https://portswigger.net/web-security/llm-attacks/lab-exploiting-insecure-output-handling-in-llms). The iframe and the T-shirt review come from the solution as it was published in 2025. They have since changed the wording.
* OWASP, [LLM05:2025 Improper Output Handling](https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/)
* MITRE, [CWE-79](https://cwe.mitre.org/data/definitions/79.html)
* The same bug with more labs: [HTB Academy: LLM Output Attacks](/writing/htb-academy-llm-output-attacks/)
