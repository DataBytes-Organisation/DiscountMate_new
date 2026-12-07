"""
CLEANING MODULE — TRUE VALUE PROMOTION (TVP)
--------------------------------------------

This module cleans the retailer datasets from Coles, Woolworths and IGA
and prepares them for harmonisation and TVP scoring.
"""

import json
import re

import pandas as pd


# ------------------------------------------------------------
# 1. STANDARDISE COLUMN NAMES
# ------------------------------------------------------------

def standardise_column_names(df: pd.DataFrame) -> pd.DataFrame:
    """Standardise column names across all retailer datasets."""

    df.columns = (
        df.columns
        .str.strip()
        .str.replace(" ", "_")
        .str.replace("-", "_")
        .str.lower()
    )

    return df


# ------------------------------------------------------------
# 2. DROP IRRELEVANT COLUMNS
# ------------------------------------------------------------

def drop_irrelevant_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Remove retailer-specific fields that are not used by TVP."""

    drop_cols = [
        "onlineaisle",
        "onlinesubcategory",
        "sapdepartmentname",
        "sapcategoryname",
        "sapsubcategoryname",
        "iga_image_zoom",
        "iga_shopping_rule_messages",
        "raw_json",
        "productwarningmessage",
        "productrestrictionmessage",
    ]

    return df.drop(
        columns=[col for col in drop_cols if col in df.columns],
        errors="ignore",
    )


# ------------------------------------------------------------
# 3. FILL MISSING VALUES
# ------------------------------------------------------------

def fill_missing_values(df: pd.DataFrame) -> pd.DataFrame:
    """Replace missing text values with empty text and numeric values with zero."""

    text_columns = df.select_dtypes(
        include=["object", "string"]
    ).columns

    numeric_columns = df.select_dtypes(
        include=["number"]
    ).columns

    df[text_columns] = df[text_columns].fillna("")
    df[numeric_columns] = df[numeric_columns].fillna(0)

    return df


# ------------------------------------------------------------
# 4. CLEAN SIZE COLUMN
# ------------------------------------------------------------

def parse_size(size):
    """Separate a product size into its numeric value and unit."""

    if not isinstance(size, str):
        return None, None

    match = re.match(
        r"(\d+\.?\d*)\s*([a-zA-Z]+)",
        size.strip(),
    )

    if not match:
        return None, None

    value, unit = match.groups()

    return float(value), unit.lower()


def clean_size_column(df: pd.DataFrame) -> pd.DataFrame:
    """Create size_value and size_unit from the original size field."""

    if "size" not in df.columns:
        return df

    parsed_sizes = df["size"].apply(parse_size)

    df["size_value"] = parsed_sizes.apply(
        lambda result: result[0]
    )

    df["size_unit"] = parsed_sizes.apply(
        lambda result: result[1]
    ).astype(object)

    return df


# ------------------------------------------------------------
# 5. CLEAN PRICE COLUMNS
# ------------------------------------------------------------

def clean_price_columns(
    df: pd.DataFrame,
    retailer: str,
) -> pd.DataFrame:
    """Convert retailer-specific price fields into common fields."""

    if retailer == "woolworths":
        df = df.rename(
            columns={
                "price": "price_now",
                "wasprice": "price_was",
            }
        )

    elif retailer == "iga":
        df = df.rename(
            columns={
                "iga_price_numeric": "price_now",
                "iga_was_price_numeric": "price_was",
            }
        )

    if "price_now" not in df.columns:
        df["price_now"] = 0

    if "price_was" not in df.columns:
        df["price_was"] = 0

    df["price_now"] = pd.to_numeric(
        df["price_now"],
        errors="coerce",
    ).fillna(0)

    df["price_was"] = pd.to_numeric(
        df["price_was"],
        errors="coerce",
    ).fillna(0)

    return df


# ------------------------------------------------------------
# 6. CLEAN TEXT FIELDS
# ------------------------------------------------------------

def clean_text_fields(df: pd.DataFrame) -> pd.DataFrame:
    """Remove unnecessary punctuation and spacing from text fields."""

    text_columns = [
        "description",
        "name",
        "brand",
    ]

    for column in text_columns:
        if column in df.columns:
            df[column] = (
                df[column]
                .astype(str)
                .str.replace(":", " ", regex=False)
                .str.replace(r"\s+", " ", regex=True)
                .str.strip()
            )

    return df


# ------------------------------------------------------------
# 7. CLEAN CATEGORY FIELDS
# ------------------------------------------------------------

def extract_iga_category(value) -> str:
    """Extract the category name from an IGA JSON category value."""

    if isinstance(value, str):
        if not value.strip():
            return ""

        try:
            value = json.loads(value)
        except (json.JSONDecodeError, TypeError):
            return ""

    if (
        isinstance(value, list)
        and value
        and isinstance(value[0], dict)
    ):
        return str(value[0].get("category", ""))

    return ""


def clean_category_fields(
    df: pd.DataFrame,
    retailer: str,
) -> pd.DataFrame:
    """Create a consistent category field for each retailer."""

    if retailer == "coles":
        return df

    if retailer == "woolworths":
        rename_columns = {}

        if "sapcategoryname" in df.columns:
            rename_columns["sapcategoryname"] = "category"

        if "sapsubcategoryname" in df.columns:
            rename_columns["sapsubcategoryname"] = "subcategory"

        if rename_columns:
            df = df.rename(columns=rename_columns)

        return df

    if retailer == "iga":
        if "iga_default_category" in df.columns:
            df["category"] = (
                df["iga_default_category"]
                .apply(extract_iga_category)
                .astype(object)
            )
        else:
            df["category"] = pd.Series(
                "",
                index=df.index,
                dtype=object,
            )

        return df

    return df


# ------------------------------------------------------------
# 8. MASTER CLEANING FUNCTION
# ------------------------------------------------------------

def clean_all(
    df: pd.DataFrame,
    retailer: str,
) -> pd.DataFrame:
    """Apply every cleaning step in the required order."""

    df = standardise_column_names(df)
    df["retailer"] = retailer
    df = drop_irrelevant_columns(df)
    df = fill_missing_values(df)
    df = clean_size_column(df)
    df = clean_price_columns(df, retailer)
    df = clean_text_fields(df)
    df = clean_category_fields(df, retailer)

    return df