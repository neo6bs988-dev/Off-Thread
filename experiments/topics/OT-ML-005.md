# Off-Thread · 로컬 논점 보고서

Windows 64비트 Python 3.12와 Python Launcher가 필요하다. 압축을 풀고 SETUP.bat을 실행한다. Y로 동의하면 전용 환경에 패키지를 설치하고 Hugging Face의 intfloat/multilingual-e5-small 모델 파일 약 490MB를 내려받아 해시를 검증한다. 설정은 한 번만 진행한다. 이후 START.bat에서 OT-DATA-003 JSON을 선택한다. API 키는 필요 없다. Git 작업 폴더 밖에서 실행한다.

출력은 사용자 홈의 .offthread/reports 안에 원문이 포함된 HTML로 보관된다. 로컬에서만 열고 검토 후 삭제한다. 집계 JSON에서도 키워드와 민감 정보가 없는지 확인한다. 논점 명칭은 검토용이며 실제 여론이나 찬반 추정에 쓰지 않는다. 제거하려면 이 도구의 .venv와 .offthread 안의 전용 모델·보고서만 확인 후 삭제한다.

## Reproduce
From this directory, run node --test report.test.js for synthetic checks (standard library only). With the dependencies in SETUP.bat installed, run python report.py --prepare once, then python report.py INPUT.json --no-open. Model source https://huggingface.co/intfloat/multilingual-e5-small (MIT). Model files are not included. No API keys. The optional flag --gguf PATH requires a local trusted chat model with a supported template and separately installed llama-cpp-python. No model is automatically acquired for this option.

The exploratory sample is one ordered OT-DATA-003 discussion with 1–300 root comments. E5 query prefix, 256-token limit, masked average and L2 normalization. KMeans uses approximately one group per six nonblank comments, capped by distinct vectors. Select the most representative of five runs by minimum squared deviation from mean pairwise membership. Seeds 0, 1, 2, 3, 7, n_init=20. Ties prefer the first seed and then input order for representatives. Group agreement averages unordered pairs across runs. Individual agreement below 60% triggers review, not removal. Blank and isolated rows stay in the denominator. Labels use repeated words weighted by inverse square root document frequency. A group absent from a prefix does not prove its argument absent.

Optional GGUF names use two central examples only for groups with at least 60% mean agreement. Quotes must match the respective source excerpts. Matching text cannot establish semantic accuracy. No LLM output determines grouping or stance. Review the two labels side by side. Report errors or abstentions separately from model quality.
