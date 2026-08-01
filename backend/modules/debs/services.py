import json
import logging
from typing import Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from modules.debs import repository as debs_repo
from modules.debs.parser import DDLParser
from modules.debs.models import DebVisibility

logger = logging.getLogger("nexdb.modules.debs.services")


class DebsEditorService:
    """
    Orchestration Service bridging React Flow (JSON) and Monaco Editor (SQL DDL).
    Handles real-time compilation, translation, and state persistence via repository.
    """

    @staticmethod
    async def sync_monaco_to_react_flow(
        db: AsyncSession, debid: int, owner_id: int, sql_ddl: str, sql_ddl_url: str
    ) -> Dict[str, Any]:
        """
        Triggered when a user types in Monaco Editor.
        Compiles raw SQL text into an ERD-compatible JSON schema and syncs the DB.
        """
        deb = await debs_repo.get_deb_by_id(db, debid)
        if not deb:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
        if deb.owner_id != owner_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this workspace")

        try:
            # 1. Translate SQL text from Monaco Editor to JSON for React Flow
            generated_json_schema = DDLParser.sql_to_json(sql_ddl)
            stringified_json = json.dumps(generated_json_schema)
            
            # 2. Persist the updated code blocks via repository
            updated_deb = await debs_repo.update_deb_schema(
                db=db,
                debid=debid,
                sql_ddl_url=sql_ddl_url,
                json_schema=stringified_json,
                health_score=deb.health_score 
            )
            
            logger.info(f"Monaco Editor synced to React Flow for Deb ID: {debid}")
            return {
                "sql_ddl": sql_ddl,
                "json_schema": generated_json_schema,
                "health_score": updated_deb.health_score
            }
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Failed to sync Monaco to React Flow: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"SQL Compilation Error: {str(e)}"
            )

    @staticmethod
    async def sync_react_flow_to_monaco(
        db: AsyncSession, debid: int, owner_id: int, json_schema_input: Dict[str, Any], sql_ddl_url: str
    ) -> Dict[str, Any]:
        """
        Triggered when a user drags/drops or links tables in React Flow Canvas.
        Generates raw relational SQL DDL text from the JSON structure and syncs the DB.
        """
        deb = await debs_repo.get_deb_by_id(db, debid)
        if not deb:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
        if deb.owner_id != owner_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this workspace")

        try:
            # 1. Translate JSON canvas components into clean SQL text code block
            generated_sql_ddl = DDLParser.json_to_sql(json_schema_input)
            stringified_json = json.dumps(json_schema_input)

            # 2. Persist state shifts to database layer
            updated_deb = await debs_repo.update_deb_schema(
                db=db,
                debid=debid,
                sql_ddl_url=sql_ddl_url,
                json_schema=stringified_json,
                health_score=deb.health_score
            )

            logger.info(f"React Flow Canvas synced to Monaco Editor for Deb ID: {debid}")
            return {
                "sql_ddl": generated_sql_ddl,
                "json_schema": json_schema_input,
                "health_score": updated_deb.health_score
            }
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Failed to sync React Flow to Monaco: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Canvas Generation Error: {str(e)}"
            )



    @staticmethod
    async def create_new_workspace(
        db: AsyncSession, owner_id: int, title: str, description: str, visibility: DebVisibility
    ) -> Any:
        """
        Initializes an empty workspace entry.
        Generates a baseline valid default JSON schema structure.
        """
        initial_empty_json = json.dumps({"tables": []})
        initial_ddl_url = ""

        return await debs_repo.create_deb(
            db=db,
            owner_id=owner_id,
            title=title,
            description=description,
            visibility=visibility,
            sql_ddl_url=initial_ddl_url,
            json_schema=initial_empty_json
        )

    @staticmethod
    async def get_workspace_by_id(db: AsyncSession, debid: int, user_id: int) -> Any:
        """
        Fetches a workspace checking security visibility access restrictions beforehand.
        """
        deb = await debs_repo.get_deb_by_id(db, debid)
        if not deb or not deb.is_active:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
        
        if deb.visibility == DebVisibility.PRIVATE and deb.owner_id != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this workspace")
            
        return deb

    @staticmethod
    async def remove_workspace_soft(db: AsyncSession, debid: int, user_id: int) -> Dict[str, str]:
        """
        Soft-deletes a workspace checking ownership bounds.
        """
        deb = await debs_repo.get_deb_by_id(db, debid)
        if not deb or not deb.is_active:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
            
        if deb.owner_id != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Ownership match failure")
            
        await debs_repo.soft_delete_deb(db, debid)
        return {"status": "success", "message": "Workspace moved to inactive records successfully"}

    @staticmethod
    async def remove_workspace_hard(db: AsyncSession, debid: int, user_id: int) -> Dict[str, str]:
        """
        Hard-deletes a workspace checking ownership bounds.
        Delegates the destructive delete execution cleanly to the repository layer.
        """
        deb = await debs_repo.get_deb_by_id(db, debid)
        if not deb:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
            
        if deb.owner_id != user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Ownership match failure")
            
        await debs_repo.delete_deb(db, debid)
        return {"status": "success", "message": "Workspace removed permanently from database records"}
