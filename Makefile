.PHONY: test-frontend test-backend eval

test-frontend:
	cd frontend && pnpm typecheck && pnpm test

test-backend:
	cd backend && ruff check app tests && pytest -v

eval:
	python ai/train.py --train ai/datasets/train_synthetic_seed.csv --test ai/datasets/test_non_synthetic_template.csv
	python ai/recommend.py
	python ai/evaluation/eval_inspector.py
	python ai/evaluation/eval_generation.py
