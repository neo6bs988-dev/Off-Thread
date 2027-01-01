# Checking whether a post is really about the issue (not in use)

We decided to use the database without this filter, so the results were not applied. The code and labels from the experiment are kept here.

1. `cand.py`: uses rules to remove copied posts, link collections, advertisements, posts under five words and posts without an issue word in the text. It then picks 300 random posts per issue and community.
2. `score.py 0 & score.py 1`: asks the public model [ModernBERT-base-zeroshot-v2.0](https://huggingface.co/MoritzLaurer/ModernBERT-base-zeroshot-v2.0) (Apache-2.0, with a reduced ONNX version placed in `m/`) only whether "this post is about X". It handles about 1,400 posts per minute on a CPU.
3. `apply.py`: writes the scores to the `post_quality` table and creates `안건별_쓸수있는글수.csv` (usable posts per issue).

`hand_labels.csv` holds the 445 labels used to set and test the threshold. Claude read the posts and assigned the labels, and no person checked them. `opinion` marks issues held out for testing, for which no stance was recorded.

We also asked whether a post expresses an opinion, but did not use the answer. Among the posts read by hand it kept 69% of supporting posts and 52% of opposing posts, which distorted the support share (`bias.py`).
