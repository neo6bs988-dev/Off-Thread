# 글이 정말 그 안건 이야기인지 거르기
1. `cand.py`: 복사 글, 링크 모음, 광고, 5단어 미만, 본문에 안건 단어가 없는 글을 규칙으로 뺀다. 남은 글에서 안건×커뮤니티마다 무작위 300개를 고른다.
2. `score.py 0 & score.py 1`: 공개 모델 [ModernBERT-base-zeroshot-v2.0](https://huggingface.co/MoritzLaurer/ModernBERT-base-zeroshot-v2.0)(Apache-2.0, 크기를 줄인 ONNX 판을 `m/`에 둠)에 "이 글은 ○○에 대한 글이다"만 묻는다. CPU로 분당 약 1,400개.
3. `apply.py`: 점수를 `post_quality` 표에 적고 `안건별_쓸수있는글수.csv`를 만든다.

`hand_labels.csv`는 판정 기준을 맞추고 시험할 때 쓴 표시 445개다. Claude가 읽고 붙였고 사람이 점검하지 않았다. `opinion`은 시험용으로 떼어 둔 안건이라 찬반을 적지 않은 것이다.

"의견이 드러난 글인가"도 물어보았지만 쓰지 않았다. 손으로 읽은 글에서 찬성 글은 69%, 반대 글은 52%가 남아 찬반 비율이 틀어졌기 때문이다(`bias.py`).
