import pandas as pd
import sys
import json

try:
    file_path = "D:\\다운로드\\2026학년도 연간학사일정_0612_홈페이지게시용.xlsx"
    # Load all sheets to see what's inside
    excel_file = pd.ExcelFile(file_path)
    
    output = {}
    for sheet_name in excel_file.sheet_names:
        df = pd.read_excel(file_path, sheet_name=sheet_name)
        # Convert first 20 rows to JSON to inspect structure
        output[sheet_name] = df.head(30).to_dict(orient='records')
        
    with open('schedule_output.json', 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print("Success")
except Exception as e:
    print(f"Error: {e}")
