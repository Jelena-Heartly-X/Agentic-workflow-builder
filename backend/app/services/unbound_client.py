import os
import httpx
from typing import Dict, Any, Optional
import json

class UnboundClient:
    def __init__(self, api_key: str = None):
        # Use the provided API key or environment variable
        self.api_key = api_key or os.getenv("UNBOUND_API_KEY", "c87829d8a0dd941e60fa2a2e265728f039534d4061b36f6a572159678eab3bca8829550ada87bc4f496d150dc4d0420a")
        self.base_url = "https://api.getunbound.ai/v1/chat/completions"
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        self.client = httpx.AsyncClient()

    async def generate(
        self,
        model: str,
        messages: list[dict],
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> Dict[str, Any]:
        """Call the Unbound API to generate text"""
        try:
            payload = {
                "model": model,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens
            }
            response = await self.client.post(
                self.base_url,
                headers=self.headers,
                json=payload,
                timeout=60.0
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            error_msg = f"Unbound API error {e.status_code}: {e.response.text}"
            print(error_msg)
            raise Exception(error_msg)
        except Exception as e:
            print(f"Error calling Unbound API: {str(e)}")
            raise

    async def close(self):
        await self.client.aclose()