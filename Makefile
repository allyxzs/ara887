.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara887 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara887 demo

grafico:
	./bin/ara887 grafico assets/grafico.svg

serve:
	./bin/ara887 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara887 grafico /tmp/ara887-grafico-check.svg
	diff assets/grafico.svg /tmp/ara887-grafico-check.svg
	./bin/ara887 demo > /dev/null

clean:
	rm -rf node_modules dist
