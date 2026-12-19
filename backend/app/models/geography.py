from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


class Constituency(Base, TimestampMixin):
    __tablename__ = "constituencies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False, index=True)
    name_en: Mapped[str] = mapped_column(String(150), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(150), nullable=False)
    district_en: Mapped[str] = mapped_column(String(100), nullable=False)
    district_ta: Mapped[str] = mapped_column(String(100), nullable=False)

    local_bodies: Mapped[list["LocalBody"]] = relationship(
        "LocalBody", back_populates="constituency"
    )


class LocalBody(Base, TimestampMixin):
    __tablename__ = "local_bodies"
    __table_args__ = (
        UniqueConstraint("constituency_id", "name_en", name="uq_local_body_constituency_name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    constituency_id: Mapped[int] = mapped_column(
        ForeignKey("constituencies.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    body_type: Mapped[str] = mapped_column(String(40), nullable=False)
    name_en: Mapped[str] = mapped_column(String(150), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(150), nullable=False)

    constituency: Mapped["Constituency"] = relationship(
        "Constituency", back_populates="local_bodies"
    )
    wards: Mapped[list["Ward"]] = relationship("Ward", back_populates="local_body")
    villages: Mapped[list["Village"]] = relationship("Village", back_populates="local_body")


class Ward(Base, TimestampMixin):
    __tablename__ = "wards"
    __table_args__ = (
        UniqueConstraint("local_body_id", "ward_number", name="uq_ward_local_body_number"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    local_body_id: Mapped[int] = mapped_column(
        ForeignKey("local_bodies.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    ward_number: Mapped[str] = mapped_column(String(20), nullable=False)
    name_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    name_ta: Mapped[str | None] = mapped_column(String(150), nullable=True)

    local_body: Mapped["LocalBody"] = relationship("LocalBody", back_populates="wards")
    streets: Mapped[list["Street"]] = relationship("Street", back_populates="ward")


class Village(Base, TimestampMixin):
    __tablename__ = "villages"
    __table_args__ = (
        UniqueConstraint("local_body_id", "name_en", name="uq_village_local_body_name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    local_body_id: Mapped[int] = mapped_column(
        ForeignKey("local_bodies.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name_en: Mapped[str] = mapped_column(String(150), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(150), nullable=False)

    local_body: Mapped["LocalBody"] = relationship("LocalBody", back_populates="villages")
    streets: Mapped[list["Street"]] = relationship("Street", back_populates="village")


class Street(Base, TimestampMixin):
    __tablename__ = "streets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ward_id: Mapped[int | None] = mapped_column(
        ForeignKey("wards.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    village_id: Mapped[int | None] = mapped_column(
        ForeignKey("villages.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    name_en: Mapped[str] = mapped_column(String(180), nullable=False)
    name_ta: Mapped[str | None] = mapped_column(String(180), nullable=True)

    ward: Mapped["Ward | None"] = relationship("Ward", back_populates="streets")
    village: Mapped["Village | None"] = relationship("Village", back_populates="streets")
