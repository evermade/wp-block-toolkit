/**
 * External dependencies
 */
import { useDebounce } from "use-debounce";

/**
 * WordPress dependecies
 */
import { __, sprintf } from "@wordpress/i18n";
import { Spinner, BaseControl, Button } from "@wordpress/components";
import { useState, RawHTML } from "@wordpress/element";
import { closeSmall } from "@wordpress/icons";

/**
 * Internal dependencies
 */
import { usePost } from "../hooks/use-post";
import { usePostSearch } from "../hooks/use-post-search";

/**
 * Constants
 */
const SEARCH_DEBOUNCE_DELAY = 500;
const SEARCH_MINIMUM_LENGTH = 3;

const PostSearchControl = ({
	type = "post",
	status = "publish",
	value = 0,
	onChange,
	placeholder = __("Search", "wp-block-toolkit"),
	label = __("Select a post", "wp-block-toolkit"),
	inputProps = {},
	filterResults = null,
	numOfInitialResults = 20,
	minimumSearchLength = SEARCH_MINIMUM_LENGTH,
	...rest
}) => {
	const [isExpanded, setIsExpanded] = useState(false);
	const [search, setSearch] = useState("");
	const [debouncedSearch] = useDebounce(search, SEARCH_DEBOUNCE_DELAY);
	const [perPage, setPerPage] = useState(numOfInitialResults);
	const [isLoadingMore, setIsLoadingMore] = useState(false);

	const selected = usePost(type, value);

	const posts = usePostSearch({
		postType: type,
		postStatus: status,
		search: debouncedSearch,
		minimumLength: minimumSearchLength,
		perPage,
	});

	const maybeHasMorePosts = posts?.length === numOfInitialResults;

	const filteredPosts = filterResults ? filterResults(posts) : posts;

	const onKeyDown = (e) => {
		if (e.key === "Escape") {
			e.preventDefault();
			setIsExpanded(false);
		}
	};

	return (
		<BaseControl
			className="wpbt-post-search-control"
			tabIndex="-1"
			label={label}
			{...rest}
		>
			<div className="wpbt-post-search-control__wrapper" onKeyDown={onKeyDown}>
				<input
					type="text"
					value={isExpanded ? search : selected?.title?.raw || ""}
					onChange={(e) => setSearch(e.currentTarget.value)}
					placeholder={placeholder}
					onFocus={() => setIsExpanded(true)}
					className="wpbt-post-search-control__input"
					{...inputProps}
				/>

				<Button
					className="wpbt-post-search-control__reset"
					icon={closeSmall}
					disabled={!value}
					onClick={() => onChange(null)}
					label={__("Reset")}
				/>
			</div>

			<div className="wpbt-post-search-control__options">
				{isExpanded && (
					<>
						<Options
							options={filteredPosts}
							search={debouncedSearch}
							minimumSearchLength={minimumSearchLength}
							renderOption={(post) => (
								<button
									key={post.id}
									className="wpbt-post-search-control__option"
									onClick={() => {
										onChange(post.id);
										setSearch("");
										setIsExpanded(false);
									}}
								>
									<RawHTML>{post?.title?.rendered}</RawHTML>
								</button>
							)}
						/>

						{maybeHasMorePosts && (
							<div className="wpbt-post-search-control__more">
								{isLoadingMore ? (
									<Spinner />
								) : (
									<button
										className="components-button is-tertiary"
										onClick={() => {
											setIsLoadingMore(true);
											setPerPage(-1);
										}}
									>
										{__("View more results", "wp-block-toolkit")}
									</button>
								)}
							</div>
						)}
					</>
				)}
			</div>
		</BaseControl>
	);
};

const Options = ({ options, search, minimumSearchLength, renderOption }) => {
	const isLoading = options === null;
	const hasOptions = options && options.length > 0;
	const hasSearch = search.length > 0;
	const hasMinimumSearchLength = search.length >= minimumSearchLength;

	if (!hasSearch) {
		return null;
	}

	if (isLoading) {
		return (
			<div className="wpbt-post-search-control__spinner">
				<Spinner />
			</div>
		);
	}

	if (!hasOptions) {
		if (!hasMinimumSearchLength) {
			return (
				<p>
					{sprintf(
						/* translators: %d: minimum number of characters required for a search. */
						__(
							"Your search needs to be at least %d characters long.",
							"wp-block-toolkit",
						),
						minimumSearchLength,
					)}
				</p>
			);
		}

		return (
			<p>{__("No posts were found with your search.", "wp-block-toolkit")}</p>
		);
	}

	return options.map(renderOption);
};

export default PostSearchControl;
