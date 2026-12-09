import argparse
import json
from pathlib import Path
from backend.data.stew import load_dataset
from backend.training.protocol import read_config

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", required=True, type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    report = load_dataset(args.dataset, read_config()).report
    text = json.dumps(report, indent=2)
    if args.output:
        args.output.write_text(text)
    else:
        print(text)

if __name__ == "__main__":
    main()
