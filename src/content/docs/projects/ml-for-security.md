---
title: "ML for Security"
description: "Three small machine-learning builds: network anomaly detection, SMS spam, and malware image classification, with what each number does and does not prove."
kind: project
tags: [machine-learning, detection, project]
date: 2026-06-01
order: 90
status: published
source: repo
---

Three small builds I did in May and June 2026 to understand how defensive models work. I care about this partly from the other direction: if a perimeter leans on ML to flag intrusions, then knowing where a model is confident and where it is blind is useful to an attacker too.

None of these are production detectors. A score on a benchmark does not transfer to real traffic.

| Build | Model | Data | Result |
|---|---|---|---|
| Network anomaly detection | Random Forest, five classes | NSL-KDD | 99.49% accuracy on a held-out split of the training file, 0.24 recall on the rarest class |
| SMS spam detector | Multinomial Naive Bayes | UCI SMS Spam Collection | A solid baseline on a small, clean dataset |
| Malware classification | ResNet50, transfer learning | malimg (malware as images) | 88.83% test accuracy across 25 families |

## Network anomaly detection

A Random Forest that labels each connection as Normal, DoS, Probe, Privilege, or Access. Many decision trees vote, and traffic where few trees vote "normal" is the traffic worth flagging. It started from an HTB Academy module.

NSL-KDD is an easy benchmark, a cleaned-up version of a 1999 dataset. The 99.49% is on a held-out split of the `KDD+` file, not on the harder `KDDTest+` set that holds attack types missing from training. The per-class numbers show what the headline hides:

```text title="held-out split"
              precision    recall  f1-score   support
      Normal       0.99      1.00      1.00     15402
         DoS       1.00      1.00      1.00     10721
       Probe       0.99      1.00      1.00      2796
   Privilege       0.62      0.24      0.34        21
      Access       0.96      0.92      0.94       764
```

The Privilege class has 21 examples in the split, and the model misses three out of four. A detector that scores 99% and misses the privilege-escalation attempts is missing the attacks you most want to catch.

Next I would test it against `KDDTest+` and reweight the rare classes. Code: [github.com/aashraymt/network-anomaly-detection](https://github.com/aashraymt/network-anomaly-detection)

## SMS spam detector

A Naive Bayes classifier over word counts. I built it to get the whole scikit-learn pipeline right: clean the text, train, tune, serialize.

Two choices mattered. Standard cleaning strips all punctuation, but I kept `$` and `!` because they carry signal in financial lures. I also chained the vectorizer and the classifier in one `Pipeline`, so test data cannot leak into the vocabulary during cross-validation.

```python
vectorizer = CountVectorizer(min_df=1, max_df=0.9, ngram_range=(1, 2))
pipeline = Pipeline([
    ("vectorizer", vectorizer),
    ("classifier", MultinomialNB())
])
param_grid = {"classifier__alpha": [0.01, 0.1, 0.15, 0.2, 0.25, 0.5, 0.75, 1.0]}
grid_search = GridSearchCV(pipeline, param_grid, cv=5, scoring="f1")
```

I tuned on F1 instead of accuracy, because a spam filter has to catch spam without flagging real messages. On sample messages the model gave about 1.00 on blatant lures and about 0.96 on a subtler account-compromise message.

The dataset is about 5,572 messages from 2011, so good scores are expected. Next I would try a modern smishing corpus and watch them drop. Code: [github.com/aashraymt/sms-spam-detector](https://github.com/aashraymt/sms-spam-detector)

## Malware classification

A PE file is a sequence of bytes. Read each byte as a pixel value, lay the bytes out in a grid, and samples from the same family show the same texture. The model only ever sees images, so nothing malicious runs. It started as a weekend ML challenge I came across.

I froze a ResNet50 pretrained on ImageNet and trained a new final layer for the 25 families in `malimg` (9,339 images), with an 80/20 split and images resized to 75x75.

```text title="training"
[i] Epoch 1 of 10: Acc: 60.60% Loss: 1.4193
[i] Epoch 5 of 10: Acc: 93.79% Loss: 0.1864
[i] Epoch 10 of 10: Acc: 96.74% Loss: 0.0997
[i] Inference accuracy: 88.83%.
```

Two limits. It sorts known malware into families and does not decide malware from benign, so this is triage and not detection. And the families are imbalanced, which makes one accuracy number look better than the rare families deserve. Next I would rebalance and report recall per class.
