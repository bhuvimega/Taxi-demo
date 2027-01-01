import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";
import { get, isObj, str } from "@/shared/utils/pick";
import { getFormOptions, sendContactMessage } from "./contact.service";

/** {enquiryTypes: {key: label}, turnstileRequired} -> what the form and the admin filter use. */
function readFormOptions(data: unknown) {
  const types = get(data, "enquiryTypes");
  return {
    turnstileRequired: get(data, "turnstileRequired") === true,
    types: isObj(types) ? Object.entries(types).flatMap(([value, label]) => (str(label) ? [{ value, label: String(label) }] : [])) : [],
  };
}

export const contactQueries = {
  options: () =>
    queryOptions({
      queryKey: queryKeys.forms.options(),
      queryFn: ({ signal }) => getFormOptions(signal),
      select: readFormOptions,
    }),
};

export const contactMutations = {
  send: () => mutationOptions({ mutationFn: sendContactMessage }),
};
