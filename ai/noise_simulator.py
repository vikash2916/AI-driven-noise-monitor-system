import requests
import time
import random

API_URL = "http://localhost:5000/api/noise"

def classify_noise(level):
    if level < 50:
        return "Low"
    elif level < 70:
        return "Medium"
    else:
        return "High"

def generate_noise_data():
    # Simulate realistic fluctuation
    base_level = 40
    # Random event: sudden spike
    if random.random() > 0.8:
        current_level = random.uniform(70, 95) # High noise event
    elif random.random() > 0.6:
        current_level = random.uniform(50, 70) # Medium noise
    else:
        current_level = random.uniform(30, 50) # Low noise
    
    return round(current_level, 2)

def main():
    print("Starting AI Noise Data Simulation...")
    print(f"Sending data to {API_URL}")
    
    while True:
        try:
            level = generate_noise_data()
            classification = classify_noise(level)
            
            data = {
                "level": level,
                "classification": classification,
                "location": "Sensor Node 1"
            }
            
            response = requests.post(API_URL, json=data)
            
            if response.status_code == 201:
                print(f"Sent: {level} dB ({classification})")
            else:
                print(f"Failed to send data: {response.status_code}")
                
        except requests.exceptions.ConnectionError:
            print("Error: Could not connect to backend. Is the server running?")
        except Exception as e:
            print(f"An error occurred: {e}")
            
        time.sleep(2) # Send data every 2 seconds

if __name__ == "__main__":
    main()
