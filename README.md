# Add the AI model (one time)
Run in a Google Colab notebook:

    !pip install "ultralytics==8.3.*" huggingface_hub
    from huggingface_hub import hf_hub_download, list_repo_files
    from ultralytics import YOLO
    repo = "dronefreak/rdd2022-yolov8n"
    name = [f for f in list_repo_files(repo) if f.endswith(".pt")][0]
    m = YOLO(hf_hub_download(repo, name))
    print(m.names)
    out = m.export(format="tfjs", imgsz=640)
    !zip -r model.zip {out}

1. Download model.zip and put model.json plus every .bin file directly in this models/ folder.
2. Check that the printed names match the order of CLASSES in js/detection.js.

This conversion has not been tested with this project; export errors may need a different ultralytics version.
The model page lists the dataset (CC BY-SA 4.0); Ultralytics YOLOv8 is AGPL-3.0. Credit both in your report.
