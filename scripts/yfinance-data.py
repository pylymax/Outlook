import sys
import os
import json
from datetime import datetime
import warnings
import io
import subprocess

# Redirect stderr to a buffer for the entire script execution.
# This captures any warnings or errors from yfinance/pandas or other sources.
original_stderr = sys.stderr
stderr_buffer = io.StringIO()
sys.stderr = stderr_buffer

# Suppress all warnings and set PYTHONWARNINGS env var
warnings.filterwarnings("ignore")
os.environ['PYTHONWARNINGS'] = 'ignore'

def safe_json_response(data, error_message=None):
    """
    Ensures we always output valid JSON to stdout.
    Includes any captured stderr output and an explicit error message if provided.
    """
    response_payload = {
        "data": data,
        "error": error_message,
        "stderr_output": stderr_buffer.getvalue().strip() # Get and strip any stderr output
    }
    try:
        json_str = json.dumps(response_payload, default=str, ensure_ascii=False)
        print(json_str)
        sys.stdout.flush()
    except Exception as e:
        # Fallback if even the error response can't be serialized
        fallback_error = {
            "error": f"Critical JSON serialization failed: {str(e)}",
            "original_error": error_message,
            "original_data_type": str(type(data)),
            "stderr_output": stderr_buffer.getvalue().strip()
        }
        print(json.dumps(fallback_error))
        sys.stdout.flush()

def install_package(package_name):
    """
    Attempt to install a package using pip
    """
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", package_name], 
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return True
    except:
        return False

def try_import_with_install():
    """
    Try to import required packages, attempt installation if they fail
    """
    try:
        import yfinance as yf
        import pandas as pd
        return yf, pd, None
    except ImportError as e:
        missing_packages = []
        
        try:
            import yfinance
        except ImportError:
            missing_packages.append("yfinance")
            
        try:
            import pandas
        except ImportError:
            missing_packages.append("pandas")
        
        # Try to install missing packages
        installation_success = True
        for package in missing_packages:
            if not install_package(package):
                installation_success = False
                break
        
        if installation_success:
            try:
                import yfinance as yf
                import pandas as pd
                return yf, pd, None
            except ImportError:
                return None, None, "Failed to import after installation attempt"
        else:
            return None, None, f"Required libraries not available: {', '.join(missing_packages)}. Please install them to access live financial data."

def get_data(symbol, endpoint):
    yf, pd, import_error = try_import_with_install()
    
    if yf is None or pd is None:
        error_msg = f"Cannot fetch {endpoint} data for {symbol}. {import_error or 'Required libraries (yfinance, pandas) are not installed.'} Please install the required Python libraries to access live financial data from Yahoo Finance."
        safe_json_response(None, error_msg)
        return

    try:
        # Validate symbol
        if not symbol or len(symbol) > 10:
            safe_json_response(None, "Invalid symbol provided.")
            return

        data = {}

        if endpoint == "info":
            try:
                ticker = yf.Ticker(symbol)
                info = ticker.info
                if not info or len(info) == 0:
                    safe_json_response(None, f"No information available for symbol {symbol}. Please verify the symbol is correct.")
                    return
                else:
                    # Extract only safe, serializable fields
                    data = {
                        "symbol": symbol,
                        "longName": info.get("longName", f"{symbol} Inc."),
                        "currentPrice": float(info.get("currentPrice", 0)) if info.get("currentPrice") else None,
                        "trailingPE": float(info.get("trailingPE", 0)) if info.get("trailingPE") else None,
                        "forwardPE": float(info.get("forwardPE", 0)) if info.get("forwardPE") else None,
                        "priceToBook": float(info.get("priceToBook", 0)) if info.get("priceToBook") else None,
                        "beta": float(info.get("beta", 1.0)) if info.get("beta") else 1.0,
                        "dividendYield": float(info.get("dividendYield", 0)) if info.get("dividendYield") else None,
                        "marketCap": int(info.get("marketCap", 0)) if info.get("marketCap") else None,
                        "sector": str(info.get("sector", "Unknown")) if info.get("sector") else "Unknown",
                        "industry": str(info.get("industry", "Unknown")) if info.get("industry") else "Unknown"
                    }
            except Exception as e:
                safe_json_response(None, f"Failed to fetch stock information for {symbol}: {str(e)}")
                return
                
        elif endpoint == "history":
            try:
                ticker = yf.Ticker(symbol)
                df = ticker.history(period="1y")
                if df.empty:
                    safe_json_response(None, f"No historical data available for symbol {symbol}. Please verify the symbol is correct.")
                    return
                else:
                    history_data = []
                    for index, row in df.iterrows():
                        history_data.append({
                            'date': index.strftime('%Y-%m-%d'),
                            'open': float(row['Open']) if pd.notna(row['Open']) else None,
                            'high': float(row['High']) if pd.notna(row['High']) else None,
                            'low': float(row['Low']) if pd.notna(row['Low']) else None,
                            'close': float(row['Close']) if pd.notna(row['Close']) else None,
                            'volume': int(row['Volume']) if pd.notna(row['Volume']) else 0,
                        })
                    data = {"history": history_data}
            except Exception as e:
                safe_json_response(None, f"Failed to fetch historical data for {symbol}: {str(e)}")
                return
                
        elif endpoint == "dividends":
            try:
                ticker = yf.Ticker(symbol)
                dividends = ticker.dividends
                if dividends.empty:
                    safe_json_response(None, f"No dividend data available for symbol {symbol}.")
                    return
                
                dividend_data = []
                for date, amount in dividends.items():
                    dividend_data.append({
                        "date": date.strftime('%Y-%m-%d'),
                        "amount": float(amount)
                    })
                
                data = {"dividends": dividend_data}
            except Exception as e:
                safe_json_response(None, f"Failed to fetch dividend data for {symbol}: {str(e)}")
                return
            
        elif endpoint == "earnings":
            try:
                ticker = yf.Ticker(symbol)
                earnings = ticker.earnings
                if earnings.empty:
                    safe_json_response(None, f"No earnings data available for symbol {symbol}.")
                    return
                
                earnings_data = []
                for index, row in earnings.iterrows():
                    earnings_data.append({
                        "year": int(index),
                        "revenue": float(row['Revenue']) if pd.notna(row['Revenue']) else None,
                        "earnings": float(row['Earnings']) if pd.notna(row['Earnings']) else None
                    })
                
                data = {"earnings": earnings_data}
            except Exception as e:
                safe_json_response(None, f"Failed to fetch earnings data for {symbol}: {str(e)}")
                return
            
        elif endpoint == "options":
            try:
                ticker = yf.Ticker(symbol)
                expirations = ticker.options
                if not expirations:
                    safe_json_response(None, f"No options data available for symbol {symbol}.")
                    return
                
                data = {"expirations": list(expirations)}
            except Exception as e:
                safe_json_response(None, f"Failed to fetch options data for {symbol}: {str(e)}")
                return
            
        elif endpoint == "holders":
            try:
                ticker = yf.Ticker(symbol)
                institutional_holders = ticker.institutional_holders
                major_holders = ticker.major_holders
                
                data = {
                    "institutional": institutional_holders.to_dict('records') if not institutional_holders.empty else [],
                    "major": major_holders.to_dict('records') if not major_holders.empty else []
                }
                
                if not data["institutional"] and not data["major"]:
                    safe_json_response(None, f"No holder data available for symbol {symbol}.")
                    return
                    
            except Exception as e:
                safe_json_response(None, f"Failed to fetch holder data for {symbol}: {str(e)}")
                return
            
        elif endpoint == "sustainability":
            try:
                ticker = yf.Ticker(symbol)
                sustainability = ticker.sustainability
                if sustainability is None or sustainability.empty:
                    safe_json_response(None, f"No sustainability data available for symbol {symbol}.")
                    return
                
                data = sustainability.to_dict('records')
            except Exception as e:
                safe_json_response(None, f"Failed to fetch sustainability data for {symbol}: {str(e)}")
                return
            
        else:
            safe_json_response(None, f"Unknown endpoint: {endpoint}. Available endpoints: info, history, dividends, earnings, options, holders, sustainability")
            return

        safe_json_response(data)
        
    except Exception as e:
        # Catch any unexpected errors during data fetching
        safe_json_response(None, f"An unexpected error occurred while fetching {endpoint} data for {symbol}: {str(e)}")

if __name__ == "__main__":
    # Main execution block
    if len(sys.argv) != 3:
        safe_json_response(None, "Usage: python yfinance-data.py <symbol> <endpoint>")
        sys.exit(1) # Exit with error code for incorrect usage
    
    symbol = sys.argv[1].upper().strip()
    endpoint = sys.argv[2].lower().strip()
    get_data(symbol, endpoint)

# Restore original stderr at the very end of the script's execution
sys.stderr = original_stderr
