import pandas as pd
import json

try:
    file_path = "D:\\다운로드\\2026학년도 연간학사일정_0612_홈페이지게시용.xlsx"
    excel_file = pd.ExcelFile(file_path)
    
    events = []
    
    for sheet_name in excel_file.sheet_names:
        df = pd.read_excel(file_path, sheet_name=sheet_name)
        
        # It's a calendar layout. We need to iterate through all cells and find keywords.
        # However, to map it to a date, we need to know the month and day.
        # Since it's complex, let's just dump cells that contain key terms to see them.
        
        for row in df.itertuples(index=False):
            for cell in row:
                if pd.notna(cell) and isinstance(cell, str):
                    if any(kw in cell for kw in ["고사", "평가", "방학", "개학", "수능", "대학수학능력시험"]):
                        events.append(cell)
                        
    with open('extracted_events.txt', 'w', encoding='utf-8') as f:
        for ev in set(events):
            f.write(f"{ev}\n")
    print("Success")
except Exception as e:
    print(f"Error: {e}")
