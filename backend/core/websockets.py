# Centralized WebSocket connection manager

import json
import logging
import asyncio
from typing import Dict, Set, Optional
from fastapi import WebSocket, status, HTTPException

from core.security import get_current_user_id
from core.redis import redis_manager
from modules.debs.reader import DebsPublicReader

logger = logging.getLogger("nexdb.core.websockets")


class WebSocketConnectionManager:
    """
    Centralized WebSocket Stream Manager (Squad A/B Shared Infrastructure).
    Handles real-time event broadcasting, secure channel handshakes,
    and integrates Redis Pub/Sub to scale live editing states horizontally.
    """

    def __init__(self) -> None:
        # Maps workspace IDs to a set of active in-memory connected WebSockets
        # Example: { debid_int: { WebSocket_instance_1, WebSocket_instance_2 } }
        self._active_connections: Dict[int, Set[WebSocket]] = {}
        
        # Keeps track of asynchronous Redis listening tasks per workspace room
        self._pubsub_tasks: Dict[int, asyncio.Task] = {}

    # ==========================================================================
    # ⚙️ 1. Lifecycle & Connection Management
    # ==========================================================================

    async def connect(self, websocket: WebSocket, debid: int, token: Optional[str]) -> Optional[int]:
        """
        Accepts an inbound WebSocket channel stream after conducting strict security verification gates.
        Spins up localized multi-room listeners via Redis Pub/Sub infrastructure.
        """
        # Step 1: Secure Handshake - Validate User JWT Identity
        try:
            if not token:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing secure token payload.")
            user_id = await get_current_user_id(token=token)
        except Exception as error:
            logger.warning(f"WebSocket handshake aborted. JWT security verification failed: {str(error)}")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return None

        # Step 2: Access Guardrail - Enforce Workspace Domain Control Boundaries via the Public Reader
        # Uses the shared Reader transaction state to evaluate room access clearances securely
        # Note: Passes local DB or directly accesses checking mechanisms based on your fusion layout
        # For simplicity in async context, it calls your static public checker interface
        has_access = await DebsPublicReader.verify_user_collaboration_access(debid=debid, user_id=user_id)
        if not has_access:
            logger.warning(f"Unauthorized WebSocket access tentacle blocked. User {user_id} denied on Deb {debid}")
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return None

        # Step 3: Accept connection stream and map it to the requested workspace room
        await websocket.accept()
        
        if debid not in self._active_connections:
            self._active_connections[debid] = set()
            # If this is the first collaborator entering the workspace room, spin up the Redis Pub/Sub traffic handler
            await self._subscribe_to_workspace_channel(debid=debid)
            
        self._active_connections[debid].add(websocket)
        logger.info(f"User {user_id} successfully bound to Live Workspace Room Stream. Target Deb ID: {debid}")
        return user_id

    async def disconnect(self, websocket: WebSocket, debid: int) -> None:
        """
        Unbinds inactive client streams and safely cleans up memory allocation channels.
        Kills idle Redis subscriber tasks when the room becomes empty.
        """
        if debid in self._active_connections:
            self._active_connections[debid].discard(websocket)
            
            # Cleanup room indexes entirely if no collaborators remain inside the workbench
            if not self._active_connections[debid]:
                del self._active_connections[debid]
                await self._unsubscribe_from_workspace_channel(debid=debid)
                
        logger.info(f"Closed active WebSocket connection stream cleanly from Workspace Room: {debid}")

    # ==========================================================================
    # 📡 2. Event Distribution & Redis Pub/Sub Synchronization
    # ==========================================================================

    async def publish_editor_event(self, debid: int, event_payload: dict) -> None:
        """
        Publishes localized editor events (typing updates, layout changes) into Redis.
        Dispatches payload data across all active Docker system nodes simultaneously.
        """
        redis_client = redis_manager.client
        channel_name = f"workspace_room_{debid}"
        
        # Serialize the structured python event payload block into plain text JSON
        stringified_payload = json.dumps(event_payload)
        await redis_client.publish(channel_name, stringified_payload)

    async def _subscribe_to_workspace_channel(self, debid: int) -> None:
        """
        Spins up a localized async background task to listen for broadcast bursts sent via Redis.
        """
        channel_name = f"workspace_room_{debid}"
        
        # Define the long-running worker task loop context
        async def redis_listener_loop():
            # Retrieve the global performance-optimized Redis singleton client wrapper
            redis_client = redis_manager.client
            pubsub = redis_client.pubsub()
            await pubsub.subscribe(channel_name)
            
            try:
                while debid in self._active_connections:
                    # Non-blocking check for outbound network channel data messages
                    message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
                    if message and message.get("type") == "message":
                        raw_data = message.get("data")
                        parsed_json = json.loads(raw_data)
                        
                        # Forward the raw compiled change state data broadcast to all active local users
                        await self._broadcast_to_local_room_sockets(debid=debid, json_data=parsed_json)
                    
                    # Yield thread control slightly to protect Python event loop execution boundaries
                    await asyncio.sleep(0.01)
            except asyncio.CancelledError:
                pass
            finally:
                await pubsub.unsubscribe(channel_name)
                await pubsub.close()

        # Register the background execution task inside the asyncio runtime environment loop
        self._pubsub_tasks[debid] = asyncio.create_task(redis_listener_loop())
        logger.info(f"Redis Pub/Sub highway listener established for distributed multi-node sync on channel: {channel_name}")

    async def _unsubscribe_from_workspace_channel(self, debid: int) -> None:
        """Safely stops background Redis listener loops when workspace rooms collapse into empty states."""
        task = self._pubsub_tasks.pop(debid, None)
        if task and not task.done():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        logger.info(f"Deallocated background Redis sync listener loop for Workspace Room: {debid}")

    async def _broadcast_to_local_room_sockets(self, debid: int, json_data: dict) -> None:
        """Dispatches data objects across all locally connected WebSocket channels in parallel."""
        if debid not in self._active_connections:
            return

        # Prepare execution tasks for parallel distribution arrays
        failed_connections = set()
        for websocket in self._active_connections[debid]:
            try:
                await websocket.send_json(json_data)
            except Exception:
                # Capture broken sockets (e.g., abrupt browser closed tabs or network drops)
                failed_connections.add(websocket)

        # Self-healing cleanup framework: remove corrupted connections instantly to protect system states
        for broken_socket in failed_connections:
            await self.disconnect(websocket=broken_socket, debid=debid)


# Instantiate the shared global WebSocket pipeline connection manager singleton
ws_manager = WebSocketConnectionManager()
