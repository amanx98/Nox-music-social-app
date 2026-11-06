from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime

class TrackDrop(SQLModel, table=True):
    """
    A direct music exchange between users — send a track recommendation
    with an embedded audio preview and a personal message.
    """
    id: Optional[int] = Field(default=None, primary_key=True)
    sender_id: int = Field(foreign_key="user.id", index=True)
    receiver_id: int = Field(foreign_key="user.id", index=True)

    track_name: str
    artist_name: str
    album_art: Optional[str] = Field(default=None, nullable=True)
    preview_url: Optional[str] = Field(default=None, nullable=True)
    message: Optional[str] = Field(default=None, nullable=True)

    created_at: datetime = Field(default_factory=datetime.utcnow, index=True)
    read_at: Optional[datetime] = Field(default=None, nullable=True)
