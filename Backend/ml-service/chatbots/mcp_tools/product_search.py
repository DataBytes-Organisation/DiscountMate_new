"""MCP-style product search tool."""

from pydantic import ValidationError

from chatbots.schemas.products import ProductSearchArguments
from chatbots.schemas.tools import ToolError, ToolResponse
from chatbots.services.product_repository import (
    MongoProductRepository,
    ProductRepositoryError,
)


TOOL_NAME = "search_products"


def run(arguments, repository=None) -> ToolResponse:
    """Find product candidates matching user-supplied criteria."""
    try:
        args = ProductSearchArguments(**(arguments or {}))
        repo = repository or MongoProductRepository()
        products = repo.search_products(
            product_name=args.product_name,
            brand=args.brand,
            pack_size=args.pack_size,
            category=args.category,
            limit=args.limit,
        )
        data = {"products": products}

        if (
            not args.brand
            and len(args.product_name.split()) == 1
            and len(products) > 1
            and all(
                str(product.get("brand", "")).lower() == args.product_name.lower()
                for product in products
            )
        ):
            data["clarification_question"] = (
                f"I found several {args.product_name} products. "
                "Which one are you looking for?"
            )

        return ToolResponse(success=True, tool=TOOL_NAME, data=data)
    except ValidationError as exc:
        return ToolResponse(
            success=False,
            tool=TOOL_NAME,
            error=ToolError(code="invalid_arguments", message=str(exc)),
        )
    except ProductRepositoryError as exc:
        return ToolResponse(
            success=False,
            tool=TOOL_NAME,
            error=ToolError(code="repository_unavailable", message=str(exc)),
        )
    except Exception as exc:
        return ToolResponse(
            success=False,
            tool=TOOL_NAME,
            error=ToolError(code="tool_error", message=str(exc)),
        )
